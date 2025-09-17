import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';

/**
 * Factory function to create auth routes
 */
export function createAuthRoutes(
  authController: AuthController,
  authMiddleware: AuthMiddleware
): Router {
  const router = Router();

  // Public routes
  router.post('/register', authMiddleware.rateLimit, authController.register.bind(authController));
  router.post('/login', authMiddleware.rateLimit, authController.login.bind(authController));
  router.post('/refresh', authController.refresh.bind(authController));

  // Protected routes
  router.post('/logout', authMiddleware.authenticate, authController.logout.bind(authController));
  router.get('/profile', authMiddleware.authenticate, authController.getProfile.bind(authController));
  router.post('/change-password', authMiddleware.authenticate, authController.changePassword.bind(authController));

  return router;
}