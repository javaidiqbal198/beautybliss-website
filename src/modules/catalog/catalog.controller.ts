import { Request, Response } from 'express';
import { catalogService } from './catalog.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { analyticsService } from '../analytics/analytics.service';
import { ANALYTICS_EVENTS } from '../../config/constants';
import { env } from '../../config/env';

function parseQuery(req: Request) {
  const q = req.query;
  return {
    q: typeof q.q === 'string' ? q.q : undefined,
    category: typeof q.category === 'string' ? q.category : undefined,
    sort: typeof q.sort === 'string' ? q.sort : undefined,
    minPrice: q.minPrice ? Number(q.minPrice) : undefined,
    maxPrice: q.maxPrice ? Number(q.maxPrice) : undefined,
    page: q.page ? Number(q.page) : 1,
    inStock: q.inStock === '1' || q.inStock === 'true',
    featured: q.featured === '1' || q.featured === 'true',
  };
}

export const catalogController = {
  // ---- Home ----
  home: asyncHandler(async (_req: Request, res: Response) => {
    const [featured, newArrivals, categories] = await Promise.all([
      catalogService.featuredProducts(8),
      catalogService.newArrivals(8),
      catalogService.listCategories(),
    ]);
    res.render('storefront/home', {
      title: 'BeautyBliss — Premium Beauty & Skincare',
      featured,
      newArrivals,
      categories,
      metaDescription:
        'Discover premium skincare, makeup and beauty essentials at BeautyBliss. Free UK delivery over £50.',
      layout: 'layouts/main',
    });
  }),

  // ---- Product listing / search / filter ----
  listProducts: asyncHandler(async (req: Request, res: Response) => {
    const query = parseQuery(req);
    const [{ items, pagination }, categories, bounds] = await Promise.all([
      catalogService.listProducts(query),
      catalogService.listCategories(),
      catalogService.priceBounds(),
    ]);

    const activeCategory = query.category
      ? categories.find((c) => c.slug === query.category)
      : undefined;

    res.render('storefront/products/list', {
      title: activeCategory ? activeCategory.name : query.q ? `Search: ${query.q}` : 'Shop all',
      products: items,
      pagination,
      categories,
      bounds,
      filters: query,
      activeCategory,
      metaDescription: activeCategory?.description ?? 'Browse the full BeautyBliss collection.',
      layout: 'layouts/main',
    });
  }),

  // ---- Product detail ----
  productDetail: asyncHandler(async (req: Request, res: Response) => {
    const product = await catalogService.getProductBySlug(req.params.slug);
    const related = await catalogService.getRelatedProducts(product.id, product.categoryId);
    await analyticsService.track(ANALYTICS_EVENTS.PAGE_VIEW, req.user?.id, {
      productId: product.id,
    });

    const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: product.reviews.filter((r) => r.rating === star).length,
    }));

    res.render('storefront/products/detail', {
      title: product.metaTitle || product.name,
      product,
      related,
      ratingBreakdown,
      metaTitle: product.metaTitle || `${product.name} | BeautyBliss`,
      metaDescription:
        product.metaDescription || product.shortDescription || product.description.slice(0, 155),
      canonical: `${env.appUrl}/products/${product.slug}`,
      jsonLd: buildProductJsonLd(product),
      layout: 'layouts/main',
    });
  }),

  // ---- Categories index ----
  listCategories: asyncHandler(async (_req: Request, res: Response) => {
    const categories = await catalogService.listCategories();
    res.render('storefront/categories', {
      title: 'Shop by category',
      categories,
      layout: 'layouts/main',
    });
  }),

  // ---- API ----
  apiListProducts: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.listProducts(parseQuery(req));
    res.json({ success: true, ...data });
  }),

  apiProductDetail: asyncHandler(async (req: Request, res: Response) => {
    const product = await catalogService.getProductBySlug(req.params.slug);
    res.json({ success: true, data: product });
  }),

  apiListCategories: asyncHandler(async (_req: Request, res: Response) => {
    const categories = await catalogService.listCategories();
    res.json({ success: true, data: categories });
  }),
};

/** Build schema.org Product structured data for SEO. */
function buildProductJsonLd(product: {
  name: string;
  description: string;
  sku: string;
  brand: string | null;
  price: number;
  ratingAverage: number;
  ratingCount: number;
  images: { url: string }[];
}) {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: product.brand || 'BeautyBliss' },
    image: product.images.map((i) => i.url),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'GBP',
      price: (product.price / 100).toFixed(2),
      availability: 'https://schema.org/InStock',
    },
  };
  if (product.ratingCount > 0) {
    data.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: product.ratingAverage.toFixed(1),
      reviewCount: product.ratingCount,
    };
  }
  return JSON.stringify(data);
}
