import { Router } from 'express';

import {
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

const router = Router();

router.get('/', getProductsController);
router.get('/:id', getProductController);
router.post('/', postProductController);
router.patch('/:id', patchProductController);
router.patch('/:id/deactivate', deactivateProductController);

// Receitas dos produtos
router.get('/:id/recipe', getProductRecipeController);
router.put('/:id/recipe', putProductRecipeController);

export { router as productsRoutes };