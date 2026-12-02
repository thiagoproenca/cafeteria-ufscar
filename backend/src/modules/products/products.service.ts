import {
  activateProduct as activateProductRepository,
  deactivateProduct as deactivateProductRepository,
  findProductById,
  insertProduct,
  listProducts,
  updateProduct as updateProductRepository,
  type CreateProductInput,
  type UpdateProductInput,
} from './products.repository.js';

import { InventoryError } from '../inventory/inventory.service.js';

function validateName(name: string) {
  if (!name || !name.trim()) {
    throw new InventoryError('O nome do produto é obrigatório.', 400);
  }

  if (name.trim().length > 120) {
    throw new InventoryError(
      'O nome do produto deve ter no máximo 120 caracteres.',
      400,
    );
  }
}

function validatePrice(price: number) {
  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isInteger(price * 100)
  ) {
    throw new InventoryError(
      'O preço deve ser positivo e ter no máximo duas casas decimais.',
      400,
    );
  }
}

function validateDescription(description: string | null) {
  if (description !== null && typeof description !== 'string') {
    throw new InventoryError('Descrição inválida.', 400);
  }
}

export async function getProducts() {
  return listProducts();
}

export async function getProduct(id: string) {
  if (!id) {
    throw new InventoryError('Identificador do produto não informado.', 400);
  }

  const product = await findProductById(id);

  if (!product) {
    throw new InventoryError('Produto não encontrado.', 404);
  }

  return product;
}

export async function createProduct(input: CreateProductInput) {
  validateName(input.name);
  validatePrice(input.price);

  if (input.description !== undefined) {
    validateDescription(input.description);
  }

  return insertProduct({
    ...input,
    name: input.name.trim(),
    description: input.description?.trim() || null,
  });
}

export async function editProduct(
  id: string,
  input: UpdateProductInput,
) {
  if (!id) {
    throw new InventoryError('Identificador do produto não informado.', 400);
  }

  if (
    input.name === undefined &&
    input.description === undefined &&
    input.price === undefined
  ) {
    throw new InventoryError('Nenhum dado foi informado para atualização.', 400);
  }

  if (input.name !== undefined) validateName(input.name);
  if (input.price !== undefined) validatePrice(input.price);

  if (input.description !== undefined) {
    validateDescription(input.description);
  }

  const product = await updateProductRepository(id, {
    ...input,
    name: input.name?.trim(),
    description:
      input.description === null
        ? null
        : input.description?.trim() ?? undefined,
  });

  if (!product) {
    throw new InventoryError(
      'Produto não encontrado ou está inativo.',
      404,
    );
  }

  return product;
}

export async function deactivateProduct(id: string) {
  if (!id) {
    throw new InventoryError('Identificador do produto não informado.', 400);
  }

  const deactivated = await deactivateProductRepository(id);

  if (!deactivated) {
    throw new InventoryError(
      'Produto não encontrado ou já está inativo.',
      404,
    );
  }

  return { message: 'Produto desativado com sucesso.' };
}

export async function activateProduct(id: string) {
  if (!id || typeof id !== 'string') {
    throw new InventoryError('ID do produto inválido.', 400);
  }

  const activated = await activateProductRepository(id);

  if (!activated) {
    throw new InventoryError(
      'Produto não encontrado ou já está ativo.',
      404,
    );
  }

  return { message: 'Produto reativado com sucesso.' };
}