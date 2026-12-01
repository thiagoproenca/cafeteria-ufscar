import {
  deactivateIngredient as deactivateIngredientRepository,
  findIngredientById,
  insertIngredient,
  listIngredients,
  updateIngredient as updateIngredientRepository,
  type CreateIngredientInput,
  type UpdateIngredientInput,
} from './ingredients.repository.js';

import { InventoryError } from './inventory.service.js';

function validateName(name: string) {
  if (!name || !name.trim()) {
    throw new InventoryError('O nome do ingrediente é obrigatório.', 400);
  }

  if (name.trim().length > 120) {
    throw new InventoryError(
      'O nome do ingrediente deve ter no máximo 120 caracteres.',
      400,
    );
  }
}

function validateMinimumQuantity(quantity: number) {
  if (
    !Number.isFinite(quantity) ||
    quantity < 0 ||
    !Number.isInteger(quantity * 1000)
  ) {
    throw new InventoryError(
      'A quantidade mínima deve ser positiva ou zero e ter no máximo três casas decimais.',
      400,
    );
  }
}

function validateUnitCode(unitCode: string) {
  if (!unitCode || !unitCode.trim() || unitCode.trim().length > 10) {
    throw new InventoryError('Unidade de medida inválida.', 400);
  }
}

export async function getIngredients() {
  return listIngredients();
}

export async function getIngredient(id: string) {
  if (!id) {
    throw new InventoryError('Identificador do ingrediente não informado.', 400);
  }

  const ingredient = await findIngredientById(id);

  if (!ingredient) {
    throw new InventoryError('Ingrediente não encontrado.', 404);
  }

  return ingredient;
}

export async function createIngredient(input: CreateIngredientInput) {
  validateName(input.name);
  validateUnitCode(input.unitCode);
  validateMinimumQuantity(input.minimumQuantity);

  try {
    return await insertIngredient({
      name: input.name.trim(),
      unitCode: input.unitCode.trim(),
      minimumQuantity: input.minimumQuantity,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === '23503'
    ) {
      throw new InventoryError('Unidade de medida não encontrada.', 400);
    }

    throw error;
  }
}

export async function editIngredient(
  id: string,
  input: UpdateIngredientInput,
) {
  if (!id) {
    throw new InventoryError('Identificador do ingrediente não informado.', 400);
  }

  if (
    input.name === undefined &&
    input.unitCode === undefined &&
    input.minimumQuantity === undefined
  ) {
    throw new InventoryError('Nenhum dado foi informado para atualização.', 400);
  }

  if (input.name !== undefined) validateName(input.name);
  if (input.unitCode !== undefined) validateUnitCode(input.unitCode);
  if (input.minimumQuantity !== undefined) {
    validateMinimumQuantity(input.minimumQuantity);
  }

  try {
    const ingredient = await updateIngredientRepository(id, {
      ...input,
      name: input.name?.trim(),
      unitCode: input.unitCode?.trim(),
    });

    if (!ingredient) {
      throw new InventoryError(
        'Ingrediente não encontrado ou está inativo.',
        404,
      );
    }

    return ingredient;
  } catch (error) {
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === '23503'
    ) {
      throw new InventoryError('Unidade de medida não encontrada.', 400);
    }

    throw error;
  }
}

export async function deactivateIngredient(id: string) {
  if (!id) {
    throw new InventoryError('Identificador do ingrediente não informado.', 400);
  }

  const deactivated = await deactivateIngredientRepository(id);

  if (!deactivated) {
    throw new InventoryError(
      'Ingrediente não encontrado ou já está inativo.',
      404,
    );
  }

  return { message: 'Ingrediente desativado com sucesso.' };
}