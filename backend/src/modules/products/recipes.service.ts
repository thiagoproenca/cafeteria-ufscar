import { InventoryError } from '../inventory/inventory.service.js';
import { findProductById } from './products.repository.js';

import {
  listProductRecipe,
  replaceProductRecipe,
  type RecipeIngredientInput,
} from './recipes.repository.js';

export async function getProductRecipe(productId: string) {
  if (!productId) {
    throw new InventoryError('Identificador do produto não informado.', 400);
  }

  const product = await findProductById(productId);

  if (!product) {
    throw new InventoryError('Produto não encontrado.', 404);
  }

  return listProductRecipe(productId);
}

export async function setProductRecipe(
  productId: string,
  ingredients: RecipeIngredientInput[],
) {
  if (!productId) {
    throw new InventoryError('Identificador do produto não informado.', 400);
  }

  const product = await findProductById(productId);

  if (!product) {
    throw new InventoryError('Produto não encontrado.', 404);
  }

  if (!product.is_active) {
    throw new InventoryError(
      'Não é possível alterar a receita de um produto inativo.',
      400,
    );
  }

  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    throw new InventoryError(
      'A receita deve conter pelo menos um ingrediente.',
      400,
    );
  }

  const ingredientIds = new Set<string>();

  for (const ingredient of ingredients) {
    if (
      !ingredient.ingredientId ||
      typeof ingredient.ingredientId !== 'string'
    ) {
      throw new InventoryError('Identificador de ingrediente inválido.', 400);
    }

    if (
      !Number.isFinite(ingredient.quantity) ||
      ingredient.quantity <= 0 ||
      !Number.isInteger(ingredient.quantity * 1000)
    ) {
      throw new InventoryError(
        'A quantidade deve ser positiva e ter no máximo três casas decimais.',
        400,
      );
    }

    if (ingredientIds.has(ingredient.ingredientId)) {
      throw new InventoryError(
        'Um ingrediente não pode aparecer duas vezes na mesma receita.',
        400,
      );
    }

    ingredientIds.add(ingredient.ingredientId);
  }

  try {
    const recipe = await replaceProductRecipe(productId, ingredients);

    return recipe;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'PRODUCT_NOT_FOUND') {
        throw new InventoryError('Produto não encontrado.', 404);
      }

      if (error.message === 'PRODUCT_INACTIVE') {
        throw new InventoryError(
          'Não é possível alterar a receita de um produto inativo.',
          400,
        );
      }

      if (error.message === 'INGREDIENT_INACTIVE_OR_NOT_FOUND') {
        throw new InventoryError(
          'Um ou mais ingredientes não foram encontrados ou estão inativos.',
          400,
        );
      }

      if ('code' in error && error.code === '23514') {
        throw new InventoryError('Quantidade de ingrediente inválida.', 400);
      }
    }

    throw error;
  }
}