import { pool } from '../../config/database.js';

export interface AuthUser {
  id: string;
  employee_id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'attendant' | 'kitchen';
}

export async function findUserByEmail(
  email: string,
): Promise<AuthUser | null> {
  const result = await pool.query<AuthUser>(
    `SELECT
       u.id,
       u.employee_id,
       e.name,
       u.email,
       u.password_hash,
       u.role
     FROM users u
     INNER JOIN employees e ON e.id = u.employee_id
     WHERE LOWER(u.email) = LOWER($1)
       AND u.is_active = TRUE
       AND e.is_active = TRUE`,
    [email],
  );

  return result.rows[0] ?? null;
}

export async function findUserById(
  userId: string,
): Promise<AuthUser | null> {
  const result = await pool.query<AuthUser>(
    `SELECT
       u.id,
       u.employee_id,
       e.name,
       u.email,
       u.password_hash,
       u.role
     FROM users u
     INNER JOIN employees e ON e.id = u.employee_id
     WHERE u.id = $1
       AND u.is_active = TRUE
       AND e.is_active = TRUE`,
    [userId],
  );

  return result.rows[0] ?? null;
}