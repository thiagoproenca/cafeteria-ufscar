import { pool } from '../../config/database.js';

export interface StockMovementInput {
  ingredientId: string;
  quantityDelta: number;
  movementType: 'entry' | 'loss' | 'adjustment';
  reason: string;
}

export async function insertStockMovement(input: StockMovementInput) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Bloqueia o ingrediente durante a operação
    const ingredientResult = await client.query(
      `SELECT current_quantity, is_active
       FROM ingredients
       WHERE id = $1
       FOR UPDATE`,
      [input.ingredientId],
    );

    if (ingredientResult.rowCount === 0) {
      throw new Error('INGREDIENT_NOT_FOUND');
    }

    if (!ingredientResult.rows[0].is_active) {
      throw new Error('INGREDIENT_INACTIVE');
    }

    // Calcula o saldo sem perder a precisão do NUMERIC do PostgreSQL
    const balanceResult = await client.query(
      `SELECT current_quantity + $1::numeric AS new_balance
       FROM ingredients
       WHERE id = $2`,
      [input.quantityDelta, input.ingredientId],
    );

    const newBalance = Number(balanceResult.rows[0].new_balance);

    if (newBalance < 0) {
      throw new Error('INSUFFICIENT_STOCK');
    }

    // Registra a movimentação
    const movementResult = await client.query(
      `INSERT INTO stock_movements (
        ingredient_id,
        quantity_delta,
        movement_type,
        reason
      )
      VALUES ($1, $2, $3, $4)
      RETURNING *`,
      [
        input.ingredientId,
        input.quantityDelta,
        input.movementType,
        input.reason,
      ],
    );

    // Atualiza o saldo do ingrediente
    const updatedIngredient = await client.query(
      `UPDATE ingredients
       SET current_quantity = current_quantity + $1::numeric,
           updated_at = NOW()
       WHERE id = $2
       RETURNING current_quantity`,
      [input.quantityDelta, input.ingredientId],
    );

    await client.query('COMMIT');

    return {
      movement: movementResult.rows[0],
      currentQuantity: updatedIngredient.rows[0].current_quantity,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
