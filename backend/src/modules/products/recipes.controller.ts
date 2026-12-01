import type { Request, Response } from 'express';

import {
  getProductRecipe,
  setProductRecipe,
} from './recipes.service.js';

import { InventoryError } from '../inventory/inventory.service.js';

export async function getProductRecipeController(
  req: Request,
  res: Response,
) {
  try {
    const recipe = await getProductRecipe(req.params.id as string);

    return res.status(200).json({ data: recipe });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function putProductRecipeController(
  req: Request,
  res: Response,
) {
  try {
    const { ingredients } = req.body;

    if (!Array.isArray(ingredients)) {
      return res.status(400).json({
        message: 'A lista de ingredientes é inválida.',
      });
    }

    for (const ingredient of ingredients) {
      if (
        typeof ingredient !== 'object' ||
        ingredient === null ||
        typeof ingredient.ingredientId !== 'string' ||
        typeof ingredient.quantity !== 'number'
      ) {
        return res.status(400).json({
          message: 'Dados de ingrediente inválidos.',
        });
      }
    }

    const recipe = await setProductRecipe(
      req.params.id as string,
      ingredients,
    );

    return res.status(200).json({
      message: 'Receita atualizada com sucesso.',
      data: recipe,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

function handleError(error: unknown, res: Response) {
  if (error instanceof InventoryError) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  console.error('Erro ao processar receita:', error);

  return res.status(500).json({
    message: 'Erro interno ao processar receita.',
  });
}