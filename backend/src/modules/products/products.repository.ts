import { pool } from '../../config/database.js';

export interface CreateProductInput {
  name: string;
  description?: string | null;
  price: number;
}

export interface UpdateProductInput {
  name?: string;
  description?: string | null;
  price?: number;
}

export async function listProducts() {
  const result = await pool.query(
    `SELECT
       id,
       name,
       description,
       price,
       is_active,
       created_at,
       updated_at
     FROM products
     ORDER BY name`,
  );

  return result.rows;
}

export async function findProductById(id: string) {
  const result = await pool.query(
    `SELECT
       id,
       name,
       description,
       price,
       is_active,
       created_at,
       updated_at
     FROM products
     WHERE id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function insertProduct(input: CreateProductInput) {
  const result = await pool.query(
    `INSERT INTO products (name, description, price)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [input.name, input.description ?? null, input.price],
  );

  return result.rows[0];
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput,
) {
  const result = await pool.query(
    `UPDATE products
     SET
       name = COALESCE($1, name),
       description = CASE
         WHEN $2::boolean THEN $3
         ELSE description
       END,
       price = COALESCE($4, price),
       updated_at = NOW()
     WHERE id = $5 AND is_active = TRUE
     RETURNING *`,
    [
      input.name ?? null,
      input.description !== undefined,
      input.description ?? null,
      input.price ?? null,
      id,
    ],
  );

  return result.rows[0] ?? null;
}

export async function deactivateProduct(id: string) {
  const result = await pool.query(
    `UPDATE products
     SET is_active = FALSE, updated_at = NOW()
     WHERE id = $1 AND is_active = TRUE
     RETURNING id`,
    [id],
  );

  return result.rowCount !== null && result.rowCount > 0;
}

export async function activateProduct(id: string) {
  const result = await pool.query(
    `UPDATE products
     SET is_active = TRUE, updated_at = NOW()
     WHERE id = $1 AND is_active = FALSE
     RETURNING id`,
    [id],
  );

  return result.rowCount !== null && result.rowCount > 0;
}