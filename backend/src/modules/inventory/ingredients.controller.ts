import type { Request, Response } from 'express';

import {
  createIngredient,
  deactivateIngredient,
  editIngredient,
  getIngredient,
  getIngredients,
} from './ingredients.service.js';

import { InventoryError } from './inventory.service.js';

export async function getIngredientsController(
  _req: Request,
  res: Response,
) {
  try {
    const ingredients = await getIngredients();

    return res.status(200).json({ data: ingredients });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getIngredientController(
  req: Request,
  res: Response,
) {
  try {
    const ingredient = await getIngredient(req.params.id as string);

    return res.status(200).json({ data: ingredient });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function postIngredientController(
  req: Request,
  res: Response,
) {
  try {
    const { name, unitCode, minimumQuantity } = req.body;

    if (
      typeof name !== 'string' ||
      typeof unitCode !== 'string' ||
      typeof minimumQuantity !== 'number'
    ) {
      return res.status(400).json({
        message: 'Dados do ingrediente inválidos.',
      });
    }

    const ingredient = await createIngredient({
      name,
      unitCode,
      minimumQuantity,
    });

    return res.status(201).json({
      message: 'Ingrediente cadastrado com sucesso.',
      data: ingredient,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function patchIngredientController(
  req: Request,
  res: Response,
) {
  try {
    const { name, unitCode, minimumQuantity } = req.body;

    if (
      (name !== undefined && typeof name !== 'string') ||
      (unitCode !== undefined && typeof unitCode !== 'string') ||
      (minimumQuantity !== undefined &&
        typeof minimumQuantity !== 'number')
    ) {
      return res.status(400).json({
        message: 'Dados de atualização inválidos.',
      });
    }

    const ingredient = await editIngredient(req.params.id as string, {
      name,
      unitCode,
      minimumQuantity,
    });

    return res.status(200).json({
      message: 'Ingrediente atualizado com sucesso.',
      data: ingredient,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deactivateIngredientController(
  req: Request,
  res: Response,
) {
  try {
    const result = await deactivateIngredient(req.params.id as string);

    return res.status(200).json(result);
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

  console.error('Erro no cadastro de ingredientes:', error);

  return res.status(500).json({
    message: 'Erro interno ao processar ingrediente.',
  });
}