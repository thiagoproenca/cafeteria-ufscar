import {
  insertStockMovement,
  type StockMovementInput,
} from './inventory.repository.js';

export class InventoryError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = 'InventoryError';
  }
}

export async function createStockMovement(input: StockMovementInput) {
  if (!input.ingredientId) {
    throw new InventoryError('Ingrediente não informado.', 400);
  }

  if (
    !Number.isFinite(input.quantityDelta) ||
    input.quantityDelta === 0 ||
    !Number.isInteger(input.quantityDelta * 1000)
  ) {
    throw new InventoryError(
      'A quantidade deve ser diferente de zero e ter no máximo três casas decimais.',
      400,
    );
  }

  if (
    input.movementType === 'entry' &&
    input.quantityDelta <= 0
  ) {
    throw new InventoryError('Uma entrada deve ter quantidade positiva.', 400);
  }

  if (
    input.movementType === 'loss' &&
    input.quantityDelta >= 0
  ) {
    throw new InventoryError('Uma perda deve ter quantidade negativa.', 400);
  }

  if (
    !['entry', 'loss', 'adjustment'].includes(input.movementType)
  ) {
    throw new InventoryError('Tipo de movimentação inválido.', 400);
  }

  if (!input.reason || !input.reason.trim()) {
    throw new InventoryError('A justificativa é obrigatória.', 400);
  }

  try {
    return await insertStockMovement({
      ...input,
      reason: input.reason.trim(),
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'INGREDIENT_NOT_FOUND') {
        throw new InventoryError('Ingrediente não encontrado.', 404);
      }

      if (error.message === 'INGREDIENT_INACTIVE') {
        throw new InventoryError('O ingrediente está inativo.', 400);
      }

      if (error.message === 'INSUFFICIENT_STOCK') {
        throw new InventoryError('Estoque insuficiente.', 409);
      }
    }

    throw error;
  }
}
