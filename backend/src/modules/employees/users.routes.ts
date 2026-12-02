import { Router } from 'express';
import { createUserController } from './users.controller.js';
import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';

const router = Router();

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin'),
  createUserController,
);

export { router as usersRoutes };