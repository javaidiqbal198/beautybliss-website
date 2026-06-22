import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { NotFoundError } from '../../utils/errors';
import { PAGINATION } from '../../config/constants';
import { buildPagination, clamp, toInt } from '../../utils/helpers';

export interface ProductQuery {
  q?: string;
  category?: string; // category slug
  minPrice?: number; // pounds
  maxPrice?: number; // pounds
  sort?: string;
  page?: number;
  pageSize?: number;
  featured?: boolean;
  inStock?: boolean;
}

const SORT_MAP: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  oldest: { createdAt: 'asc' },
  price_asc: { price: 'asc' },
  price_desc: { price: 'desc' },
  name_asc: { name: 'asc' },
  name_desc: { name: 'desc' },
  rating: { ratingAverage: 'desc' },
  popular: { ratingCount: 'desc' },
};

export const catalogService = {
  /** Paginated, filtered, sorted product listing for the storefront. */
  async listProducts(query: ProductQuery) {
    const page = clamp(toInt(query.page, 1), 1, 100000);
    const pageSize = clamp(
      toInt(query.pageSize, PAGINATION.DEFAULT_PAGE_SIZE),
      1,
      PAGINATION.MAX_PAGE_SIZE
    );

    const where: Prisma.ProductWhereInput = { isActive: true };

    if (query.q) {
      const term = query.q.trim();
      where.OR = [
        { name: { contains: term } },
        { description: { contains: term } },
        { brand: { contains: term } },
        { shortDescription: { contains: term } },
      ];
    }
    if (query.category) {
      where.category = { slug: query.category };
    }
    if (query.featured) where.isFeatured = true;
    if (query.inStock) where.stock = { gt: 0 };

    if (query.minPrice != null || query.maxPrice != null) {
      where.price = {};
      if (query.minPrice != null) where.price.gte = Math.round(query.minPrice * 100);
      if (query.maxPrice != null) where.price.lte = Math.round(query.maxPrice * 100);
    }

    const orderBy = SORT_MAP[query.sort ?? 'newest'] ?? SORT_MAP.newest;

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          images: { orderBy: { position: 'asc' }, take: 1 },
          category: { select: { name: true, slug: true } },
        },
      }),
    ]);

    return { items, pagination: buildPagination(total, page, pageSize) };
  },

  /** Full product detail by slug, including images, category and approved reviews. */
  async getProductBySlug(slug: string) {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { position: 'asc' } },
        category: true,
        reviews: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { firstName: true, lastName: true } } },
        },
      },
    });
    if (!product || !product.isActive) {
      throw new NotFoundError('Product not found');
    }
    return product;
  },

  /** Related products from the same category. */
  async getRelatedProducts(productId: string, categoryId: string, limit = 4) {
    return prisma.product.findMany({
      where: { categoryId, isActive: true, id: { not: productId } },
      take: limit,
      orderBy: { ratingAverage: 'desc' },
      include: { images: { orderBy: { position: 'asc' }, take: 1 } },
    });
  },

  async featuredProducts(limit = 8) {
    return prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { images: { orderBy: { position: 'asc' }, take: 1 } },
    });
  },

  async newArrivals(limit = 8) {
    return prisma.product.findMany({
      where: { isActive: true },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { images: { orderBy: { position: 'asc' }, take: 1 } },
    });
  },

  // ----- Categories -----
  async listCategories() {
    return prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  },

  async getCategoryBySlug(slug: string) {
    const category = await prisma.category.findUnique({ where: { slug } });
    if (!category || !category.isActive) throw new NotFoundError('Category not found');
    return category;
  },

  /** Min/max price bounds across the active catalog (for filter UI). */
  async priceBounds() {
    const agg = await prisma.product.aggregate({
      where: { isActive: true },
      _min: { price: true },
      _max: { price: true },
    });
    return {
      min: Math.floor((agg._min.price ?? 0) / 100),
      max: Math.ceil((agg._max.price ?? 10000) / 100),
    };
  },
};
