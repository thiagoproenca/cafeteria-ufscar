import { pool } from '../../config/database.js';

export interface CreateUserInput {
  employeeId: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'attendant' | 'kitchen';
}

export async function findEmployeeForUser(employeeId: string) {
  const result = await pool.query(
    `SELECT id, name, is_active
     FROM employees
     WHERE id = $1`,
    [employeeId],
  );

  return result.rows[0] ?? null;
}

export async function findUserByEmployeeId(employeeId: string) {
  const result = await pool.query(
    `SELECT id
     FROM users
     WHERE employee_id = $1`,
    [employeeId],
  );

  return result.rows[0] ?? null;
}

export async function findUserByEmail(email: string) {
  const result = await pool.query(
    `SELECT id
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email],
  );

  return result.rows[0] ?? null;
}

export async function insertUser(input: CreateUserInput) {
  const result = await pool.query(
    `INSERT INTO users (
       employee_id,
       email,
       password_hash,
       role
     )
     VALUES ($1, $2, $3, $4)
     RETURNING
       id,
       employee_id,
       email,
       role,
       is_active,
       created_at`,
    [
      input.employeeId,
      input.email,
      input.passwordHash,
      input.role,
    ],
  );

  return result.rows[0];
}