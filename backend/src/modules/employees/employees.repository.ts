import { pool } from '../../config/database.js';

export interface CreateEmployeeInput {
  name: string;
}

export async function listEmployees() {
  const result = await pool.query(
    `SELECT
       e.id,
       e.name,
       e.is_active,
       e.created_at,
       e.updated_at,
       u.id AS user_id,
       u.email,
       u.role
     FROM employees e
     LEFT JOIN users u ON u.employee_id = e.id
     ORDER BY e.name`,
  );

  return result.rows;
}

export async function findEmployeeById(id: string) {
  const result = await pool.query(
    `SELECT
       e.id,
       e.name,
       e.is_active,
       e.created_at,
       e.updated_at,
       u.id AS user_id,
       u.email,
       u.role
     FROM employees e
     LEFT JOIN users u ON u.employee_id = e.id
     WHERE e.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function insertEmployee(input: CreateEmployeeInput) {
  const result = await pool.query(
    `INSERT INTO employees (name)
     VALUES ($1)
     RETURNING *`,
    [input.name],
  );

  return result.rows[0];
}

export async function updateEmployee(id: string, name: string) {
  const result = await pool.query(
    `UPDATE employees
     SET name = $1, updated_at = NOW()
     WHERE id = $2 AND is_active = TRUE
     RETURNING *`,
    [name, id],
  );

  return result.rows[0] ?? null;
}

export async function deactivateEmployee(id: string) {
  const result = await pool.query(
    `UPDATE employees
     SET is_active = FALSE, updated_at = NOW()
     WHERE id = $1 AND is_active = TRUE
     RETURNING id`,
    [id],
  );

  return result.rowCount !== null && result.rowCount > 0;
}