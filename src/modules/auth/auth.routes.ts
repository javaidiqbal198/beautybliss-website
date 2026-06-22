import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../middleware/validate';
import { registerSchema, loginSchema } from './auth.validation';
import { authLimiter } from '../../middleware/security';

const router = Router();

// Web (server-rendered) auth pages
router.get('/register', authController.showRegister);
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.get('/login', authController.showLogin);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.get('/logout', authController.logout);
router.post('/logout', authController.logout);

export default router;

// API auth router (JSON)
export const authApiRouter = Router();
authApiRouter.post('/register', authLimiter, validate(registerSchema), authController.apiRegister);
authApiRouter.post('/login', authLimiter, validate(loginSchema), authController.apiLogin);
