import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authController } from '../controllers/authController.js';

export function authRoutes(jwtSecret) {
  const router = Router();
  const controller = authController(jwtSecret);
  // Slows down password guessing.
  router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, message: { error: 'Too many attempts, try later' } }));
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  return router;
}
