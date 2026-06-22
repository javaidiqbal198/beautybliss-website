import { prisma } from '../../lib/prisma';
import { hashPassword, verifyPassword } from '../../lib/password';
import { BadRequestError, NotFoundError } from '../../utils/errors';

export const accountService = {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundError('User not found');
    return user;
  },

  async updateProfile(
    userId: string,
    data: { firstName: string; lastName: string; phone?: string }
  ) {
    return prisma.user.update({
      where: { id: userId },
      data: { firstName: data.firstName, lastName: data.lastName, phone: data.phone || null },
    });
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const ok = await verifyPassword(currentPassword, user.passwordHash);
    if (!ok) throw new BadRequestError('Your current password is incorrect');
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(newPassword) },
    });
  },

  // ----- Addresses -----
  async listAddresses(userId: string) {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  },

  async addAddress(userId: string, data: Record<string, string | boolean | undefined>) {
    if (data.isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    return prisma.address.create({
      data: {
        userId,
        label: (data.label as string) || 'Home',
        fullName: data.fullName as string,
        line1: data.line1 as string,
        line2: (data.line2 as string) || null,
        city: data.city as string,
        state: (data.state as string) || null,
        postalCode: data.postalCode as string,
        country: (data.country as string) || 'United Kingdom',
        phone: (data.phone as string) || null,
        isDefault: Boolean(data.isDefault),
      },
    });
  },

  async deleteAddress(userId: string, addressId: string) {
    const address = await prisma.address.findUnique({ where: { id: addressId } });
    if (!address || address.userId !== userId) throw new NotFoundError('Address not found');
    await prisma.address.delete({ where: { id: addressId } });
  },
};
