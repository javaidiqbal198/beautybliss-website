import { prisma } from '../../lib/prisma';
import { slugify } from '../../utils/helpers';
import { NotFoundError, ConflictError } from '../../utils/errors';

interface ProductInput {
  name: string;
  brand?: string;
  shortDescription?: string;
  description: string;
  price: number; // pence
  compareAtPrice?: number | null;
  sku: string;
  stock: number;
  lowStockAlert?: number;
  categoryId: string;
  isActive?: boolean;
  isFeatured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  imageUrls?: string[];
}

async function uniqueSlug(base: string, model: 'product' | 'category', ignoreId?: string) {
  let slug = slugify(base);
  let suffix = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing =
      model === 'product'
        ? await prisma.product.findUnique({ where: { slug } })
        : await prisma.category.findUnique({ where: { slug } });
    if (!existing || existing.id === ignoreId) return slug;
    slug = `${slugify(base)}-${++suffix}`;
  }
}

export const adminService = {
  // ───────── Products ─────────
  async listProducts(q?: string) {
    return prisma.product.findMany({
      where: q
        ? { OR: [{ name: { contains: q } }, { sku: { contains: q } }, { brand: { contains: q } }] }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { name: true } },
        images: { take: 1, orderBy: { position: 'asc' } },
      },
    });
  },

  async getProduct(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { images: { orderBy: { position: 'asc' } } },
    });
    if (!product) throw new NotFoundError('Product not found');
    return product;
  },

  async createProduct(input: ProductInput) {
    const existingSku = await prisma.product.findUnique({ where: { sku: input.sku } });
    if (existingSku) throw new ConflictError('A product with this SKU already exists');

    const slug = await uniqueSlug(input.name, 'product');
    return prisma.product.create({
      data: {
        name: input.name,
        slug,
        brand: input.brand || null,
        shortDescription: input.shortDescription || null,
        description: input.description,
        price: input.price,
        compareAtPrice: input.compareAtPrice ?? null,
        sku: input.sku,
        stock: input.stock,
        lowStockAlert: input.lowStockAlert ?? 5,
        categoryId: input.categoryId,
        isActive: input.isActive ?? true,
        isFeatured: input.isFeatured ?? false,
        metaTitle: input.metaTitle || null,
        metaDescription: input.metaDescription || null,
        images: {
          create: (input.imageUrls ?? []).map((url, idx) => ({
            url,
            position: idx,
            isPrimary: idx === 0,
            alt: input.name,
          })),
        },
      },
    });
  },

  async updateProduct(id: string, input: ProductInput) {
    const product = await this.getProduct(id);
    if (input.sku !== product.sku) {
      const dupe = await prisma.product.findUnique({ where: { sku: input.sku } });
      if (dupe) throw new ConflictError('A product with this SKU already exists');
    }
    const slug =
      input.name !== product.name ? await uniqueSlug(input.name, 'product', id) : product.slug;

    // Replace images if a new set is provided
    if (input.imageUrls && input.imageUrls.length) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
    }

    return prisma.product.update({
      where: { id },
      data: {
        name: input.name,
        slug,
        brand: input.brand || null,
        shortDescription: input.shortDescription || null,
        description: input.description,
        price: input.price,
        compareAtPrice: input.compareAtPrice ?? null,
        sku: input.sku,
        stock: input.stock,
        lowStockAlert: input.lowStockAlert ?? 5,
        categoryId: input.categoryId,
        isActive: input.isActive ?? true,
        isFeatured: input.isFeatured ?? false,
        metaTitle: input.metaTitle || null,
        metaDescription: input.metaDescription || null,
        ...(input.imageUrls && input.imageUrls.length
          ? {
              images: {
                create: input.imageUrls.map((url, idx) => ({
                  url,
                  position: idx,
                  isPrimary: idx === 0,
                  alt: input.name,
                })),
              },
            }
          : {}),
      },
    });
  },

  async deleteProduct(id: string) {
    await this.getProduct(id);
    await prisma.product.delete({ where: { id } });
  },

  async adjustStock(id: string, stock: number) {
    await this.getProduct(id);
    return prisma.product.update({ where: { id }, data: { stock } });
  },

  async lowStockProducts() {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { stock: 'asc' },
      include: { category: { select: { name: true } } },
    });
    return products.filter((p) => p.stock <= p.lowStockAlert);
  },

  // ───────── Categories ─────────
  async listCategories() {
    return prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  },

  async createCategory(data: { name: string; description?: string; imageUrl?: string }) {
    const slug = await uniqueSlug(data.name, 'category');
    return prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
      },
    });
  },

  async updateCategory(
    id: string,
    data: { name: string; description?: string; imageUrl?: string; isActive?: boolean }
  ) {
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundError('Category not found');
    const slug =
      data.name !== category.name ? await uniqueSlug(data.name, 'category', id) : category.slug;
    return prisma.category.update({
      where: { id },
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        isActive: data.isActive ?? category.isActive,
      },
    });
  },

  async deleteCategory(id: string) {
    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      throw new ConflictError('Cannot delete a category that still contains products');
    }
    await prisma.category.delete({ where: { id } });
  },

  // ───────── Customers ─────────
  async listCustomers(q?: string) {
    return prisma.user.findMany({
      where: {
        role: 'CUSTOMER',
        OR: q
          ? [{ email: { contains: q } }, { firstName: { contains: q } }, { lastName: { contains: q } }]
          : undefined,
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    });
  },

  async getCustomer(id: string) {
    const customer = await prisma.user.findUnique({
      where: { id },
      include: {
        orders: { orderBy: { createdAt: 'desc' }, include: { items: true } },
        addresses: true,
      },
    });
    if (!customer) throw new NotFoundError('Customer not found');
    return customer;
  },

  async setCustomerActive(id: string, isActive: boolean) {
    return prisma.user.update({ where: { id }, data: { isActive } });
  },

  // ───────── Discounts ─────────
  async listDiscounts() {
    return prisma.discount.findMany({ orderBy: { createdAt: 'desc' } });
  },

  async createDiscount(data: {
    code: string;
    description?: string;
    type: string;
    value: number;
    minSpend?: number;
    maxRedemptions?: number | null;
    startsAt?: Date | null;
    expiresAt?: Date | null;
    isActive?: boolean;
  }) {
    const code = data.code.trim().toUpperCase();
    const existing = await prisma.discount.findUnique({ where: { code } });
    if (existing) throw new ConflictError('A discount with this code already exists');
    return prisma.discount.create({
      data: {
        code,
        description: data.description || null,
        type: data.type,
        value: data.value,
        minSpend: data.minSpend ?? 0,
        maxRedemptions: data.maxRedemptions ?? null,
        startsAt: data.startsAt ?? null,
        expiresAt: data.expiresAt ?? null,
        isActive: data.isActive ?? true,
      },
    });
  },

  async toggleDiscount(id: string) {
    const d = await prisma.discount.findUnique({ where: { id } });
    if (!d) throw new NotFoundError('Discount not found');
    return prisma.discount.update({ where: { id }, data: { isActive: !d.isActive } });
  },

  async deleteDiscount(id: string) {
    await prisma.discount.delete({ where: { id } });
  },

  // ───────── Promotions ─────────
  async listPromotions() {
    return prisma.promotion.findMany({ orderBy: { position: 'asc' } });
  },

  async createPromotion(data: {
    title: string;
    description?: string;
    bannerImage?: string;
    linkUrl?: string;
    position?: number;
    isActive?: boolean;
  }) {
    return prisma.promotion.create({
      data: {
        title: data.title,
        description: data.description || null,
        bannerImage: data.bannerImage || null,
        linkUrl: data.linkUrl || null,
        position: data.position ?? 0,
        isActive: data.isActive ?? true,
      },
    });
  },

  async deletePromotion(id: string) {
    await prisma.promotion.delete({ where: { id } });
  },
};
