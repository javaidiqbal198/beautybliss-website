import { prisma } from '../../lib/prisma';
import { hashPassword, verifyPassword } from '../../lib/password';
import { signToken } from '../../lib/jwt';
import { ConflictError, UnauthorizedError } from '../../utils/errors';
import { sendMail } from '../../lib/mailer';
import { logger } from '../../lib/logger';
import { RegisterInput } from './auth.validation';
import { Role } from '../../config/constants';

export interface AuthResult {
  user: { id: string; email: string; firstName: string; lastName: string; role: Role };
  token: string;
}

export const authService = {
  /** Register a new customer, hash their password and issue a token. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictError('An account with that email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone || null,
        role: 'CUSTOMER',
        cart: { create: {} }, // every customer gets a cart
      },
    });

    logger.info('New customer registered', { userId: user.id, email: user.email });

    await sendMail({
      to: user.email,
      subject: `Welcome to BeautyBliss, ${user.firstName}! 🎉`,
      template: 'welcome',
      context: { firstName: user.firstName },
    });

    return this.toAuthResult(user);
  },

  /** Validate credentials and issue a token. */
  async login(email: string, password: string): Promise<AuthResult> {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid email or password');
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedError('Invalid email or password');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    logger.info('User logged in', { userId: user.id });

    return this.toAuthResult(user);
  },

  toAuthResult(user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  }): AuthResult {
    const role = user.role as Role;
    const token = signToken({ sub: user.id, email: user.email, role });
    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role,
      },
      token,
    };
  },
};
