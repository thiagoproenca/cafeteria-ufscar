import { Router } from 'express';
import {
  getCurrentUserController,
  loginController,
} from './auth.controller.js';
import { authenticateToken } from '../../middlewares/auth.middleware.js';

const router = Router();

router.post('/login', loginController);

router.get('/me', authenticateToken, getCurrentUserController);

export { router as authRoutes };