import type { Request, Response } from 'express';

import {
  activateProduct,
  createProduct,
  deactivateProduct,
  editProduct,
  getProduct,
  getProducts,
} from './products.service.js';

import { InventoryError } from '../inventory/inventory.service.js';

export async function getProductsController(
  _req: Request,
  res: Response,
) {
  try {
    const products = await getProducts();

    return res.status(200).json({ data: products });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getProductController(
  req: Request,
  res: Response,
) {
  try {
    const product = await getProduct(req.params.id as string);

    return res.status(200).json({ data: product });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function postProductController(
  req: Request,
  res: Response,
) {
  try {
    const { name, description, price } = req.body;

    if (
      typeof name !== 'string' ||
      typeof price !== 'number' ||
      (description !== undefined &&
        description !== null &&
        typeof description !== 'string')
    ) {
      return res.status(400).json({
        message: 'Dados do produto inválidos.',
      });
    }

    const product = await createProduct({
      name,
      description,
      price,
    });

    return res.status(201).json({
      message: 'Produto cadastrado com sucesso.',
      data: product,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function patchProductController(
  req: Request,
  res: Response,
) {
  try {
    const { name, description, price } = req.body;

    if (
      (name !== undefined && typeof name !== 'string') ||
      (price !== undefined && typeof price !== 'number') ||
      (description !== undefined &&
        description !== null &&
        typeof description !== 'string')
    ) {
      return res.status(400).json({
        message: 'Dados de atualização inválidos.',
      });
    }

    const product = await editProduct(req.params.id as string, {
      name,
      description,
      price,
    });

    return res.status(200).json({
      message: 'Produto atualizado com sucesso.',
      data: product,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deactivateProductController(
  req: Request,
  res: Response,
) {
  try {
    const result = await deactivateProduct(req.params.id as string);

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

  console.error('Erro no cadastro de produtos:', error);

  return res.status(500).json({
    message: 'Erro interno ao processar produto.',
  });
}

export async function activateProductController(
  req: Request,
  res: Response,
) {
  try {
    const result = await activateProduct(req.params.id as string);
    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res);
  }
}