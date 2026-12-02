import { Router } from 'express';

import { postStockMovement } from './inventory.controller.js';

import {
  deactivateIngredientController,
  getIngredientController,
  getIngredientsController,
  patchIngredientController,
  postIngredientController,
} from './ingredients.controller.js';

import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';
import { permissions } from '../../shared/permissions.js';

const router = Router();

// Movimentações de estoque
router.post(
  '/movements',
  authenticateToken,
  authorizeRoles(...permissions.inventory.manage),
  postStockMovement,
);

// Consulta de ingredientes
router.get(
  '/ingredients',
  authenticateToken,
  authorizeRoles(...permissions.ingredients.read),
  getIngredientsController,
);

router.get(
  '/ingredients/:id',
  authenticateToken,
  authorizeRoles(...permissions.ingredients.read),
  getIngredientController,
);

// Gerenciamento de ingredientes
router.post(
  '/ingredients',
  authenticateToken,
  authorizeRoles(...permissions.ingredients.manage),
  postIngredientController,
);

router.patch(
  '/ingredients/:id',
  authenticateToken,
  authorizeRoles(...permissions.ingredients.manage),
  patchIngredientController,
);

router.patch(
  '/ingredients/:id/deactivate',
  authenticateToken,
  authorizeRoles(...permissions.ingredients.manage),
  deactivateIngredientController,
);

export { router as inventoryRoutes };