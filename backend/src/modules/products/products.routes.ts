import { Router } from 'express';

import {
  activateProductController,
  deactivateProductController,
  getProductController,
  getProductsController,
  patchProductController,
  postProductController,
} from './products.controller.js';

import {
  getProductRecipeController,
  putProductRecipeController,
} from './recipes.controller.js';

import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';
import { permissions } from '../../shared/permissions.js';

const router = Router();

// Consultas de produtos
router.get(
  '/',
  authenticateToken,
  authorizeRoles(...permissions.products.read),
  getProductsController,
);

router.get(
  '/:id',
  authenticateToken,
  authorizeRoles(...permissions.products.read),
  getProductController,
);

// Gerenciamento de produtos
router.post(
  '/',
  authenticateToken,
  authorizeRoles(...permissions.products.manage),
  postProductController,
);

router.patch(
  '/:id',
  authenticateToken,
  authorizeRoles(...permissions.products.manage),
  patchProductController,
);

router.patch(
  '/:id/deactivate',
  authenticateToken,
  authorizeRoles(...permissions.products.manage),
  deactivateProductController,
);

router.patch(
  '/:id/activate',
  authenticateToken,
  authorizeRoles(...permissions.products.manage),
  activateProductController,
);

// Consultas e gerenciamento de receitas
router.get(
  '/:id/recipe',
  authenticateToken,
  authorizeRoles(...permissions.products.read),
  getProductRecipeController,
);

router.put(
  '/:id/recipe',
  authenticateToken,
  authorizeRoles(...permissions.products.manage),
  putProductRecipeController,
);

export { router as productsRoutes };