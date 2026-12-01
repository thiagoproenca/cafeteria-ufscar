import { pool } from '../../config/database.js';

export interface CreateIngredientInput {
  name: string;
  unitCode: string;
  minimumQuantity: number;
}

export interface UpdateIngredientInput {
  name?: string;
  unitCode?: string;
  minimumQuantity?: number;
}

export async function listIngredients() {
  const result = await pool.query(
    `SELECT
       i.id,
       i.name,
       i.unit_code,
       u.name AS unit_name,
       u.dimension AS unit_dimension,
       i.current_quantity,
       i.minimum_quantity,
       i.is_active,
       i.created_at,
       i.updated_at
     FROM ingredients i
     JOIN measurement_units u ON u.code = i.unit_code
     ORDER BY i.name`,
  );

  return result.rows;
}

export async function findIngredientById(id: string) {
  const result = await pool.query(
    `SELECT
       i.id,
       i.name,
       i.unit_code,
       u.name AS unit_name,
       u.dimension AS unit_dimension,
       i.current_quantity,
       i.minimum_quantity,
       i.is_active,
       i.created_at,
       i.updated_at
     FROM ingredients i
     JOIN measurement_units u ON u.code = i.unit_code
     WHERE i.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function insertIngredient(input: CreateIngredientInput) {
  const result = await pool.query(
    `INSERT INTO ingredients (
       name, unit_code, minimum_quantity
     )
     VALUES ($1, $2, $3)
     RETURNING *`,
    [input.name, input.unitCode, input.minimumQuantity],
  );

  return result.rows[0];
}

export async function updateIngredient(
  id: string,
  input: UpdateIngredientInput,
) {
  const result = await pool.query(
    `UPDATE ingredients
     SET
       name = COALESCE($1, name),
       unit_code = COALESCE($2, unit_code),
       minimum_quantity = COALESCE($3, minimum_quantity),
       updated_at = NOW()
     WHERE id = $4 AND is_active = TRUE
     RETURNING *`,
    [
      input.name ?? null,
      input.unitCode ?? null,
      input.minimumQuantity ?? null,
      id,
    ],
  );

  return result.rows[0] ?? null;
}

export async function deactivateIngredient(id: string) {
  const result = await pool.query(
    `UPDATE ingredients
     SET is_active = FALSE, updated_at = NOW()
     WHERE id = $1 AND is_active = TRUE
     RETURNING id`,
    [id],
  );

  return result.rowCount !== null && result.rowCount > 0;
}