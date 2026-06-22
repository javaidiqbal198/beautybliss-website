import { prisma } from '../../lib/prisma';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { ReviewStatus } from '../../config/constants';

export const reviewService = {
  /**
   * Create or update a customer's review for a product. Customers may only
   * review products they have purchased (verified purchase). Recomputes the
   * product's aggregate rating afterwards.
   */
  async submit(userId: string, productId: string, rating: number, body: string, title?: string) {
    if (rating < 1 || rating > 5) throw new BadRequestError('Rating must be between 1 and 5');

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundError('Product not found');

    const purchased = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId, status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } },
      },
    });
    if (!purchased) {
      throw new BadRequestError('You can only review products you have purchased');
    }

    await prisma.review.upsert({
      where: { productId_userId: { productId, userId } },
      create: { productId, userId, rating, body, title: title || null, status: 'APPROVED' },
      update: { rating, body, title: title || null },
    });

    await this.recomputeRating(productId);
  },

  /** Recompute and persist a product's rating average & count (approved only). */
  async recomputeRating(productId: string) {
    const agg = await prisma.review.aggregate({
      where: { productId, status: 'APPROVED' },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await prisma.product.update({
      where: { id: productId },
      data: {
        ratingAverage: agg._avg.rating ?? 0,
        ratingCount: agg._count._all,
      },
    });
  },

  async listForProduct(productId: string) {
    return prisma.review.findMany({
      where: { productId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { firstName: true, lastName: true } } },
    });
  },

  // ----- Admin moderation -----
  async listAll(status?: ReviewStatus) {
    return prisma.review.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        product: { select: { name: true, slug: true } },
      },
    });
  },

  async setStatus(reviewId: string, status: ReviewStatus) {
    const review = await prisma.review.update({
      where: { id: reviewId },
      data: { status },
    });
    await this.recomputeRating(review.productId);
    return review;
  },

  async remove(reviewId: string) {
    const review = await prisma.review.delete({ where: { id: reviewId } });
    await this.recomputeRating(review.productId);
  },
};
