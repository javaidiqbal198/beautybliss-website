import { prisma } from '../../lib/prisma';
import { NotFoundError } from '../../utils/errors';

export const wishlistService = {
  async list(userId: string) {
    return prisma.wishlistItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
      },
    });
  },

  async add(userId: string, productId: string) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundError('Product not found');
    // upsert keeps the operation idempotent
    return prisma.wishlistItem.upsert({
      where: { userId_productId: { userId, productId } },
      create: { userId, productId },
      update: {},
    });
  },

  async remove(userId: string, productId: string) {
    await prisma.wishlistItem.deleteMany({ where: { userId, productId } });
  },

  async has(userId: string, productId: string) {
    const item = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    return Boolean(item);
  },

  async count(userId: string) {
    return prisma.wishlistItem.count({ where: { userId } });
  },
};
