import 'express-session';
import { Role } from '../config/constants';

declare global {
  namespace Express {
    interface AuthUser {
      id: string;
      email: string;
      role: Role;
      firstName?: string;
      lastName?: string;
    }
    interface Request {
      user?: AuthUser;
      requestId?: string;
      flash?: (type: string, message: string) => void;
    }
    interface Locals {
      currentUser?: AuthUser | null;
      cartCount?: number;
    }
  }
}

declare module 'express-session' {
  interface SessionData {
    token?: string;
    flash?: { type: string; message: string }[];
    csrfToken?: string;
  }
}

export {};
