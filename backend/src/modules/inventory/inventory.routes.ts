import { Router } from 'express';

import { postStockMovement } from './inventory.controller.js';

import {
  deactivateIngredientController,
  getIngredientController,
  getIngredientsController,
  patchIngredientController,
  postIngredientController,
} from './ingredients.controller.js';

const router = Router();

// Movimentações de estoque
router.post('/movements', postStockMovement);

// Cadastro de ingredientes
router.get('/ingredients', getIngredientsController);
router.get('/ingredients/:id', getIngredientController);
router.post('/ingredients', postIngredientController);
router.patch('/ingredients/:id', patchIngredientController);
router.patch(
  '/ingredients/:id/deactivate',
  deactivateIngredientController,
);

export { router as inventoryRoutes };