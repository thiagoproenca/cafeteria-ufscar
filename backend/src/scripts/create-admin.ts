import 'dotenv/config';
import bcrypt from 'bcrypt';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { pool } from '../config/database.js';

const rl = createInterface({ input, output });

async function main() {
  const name = (await rl.question('Nome do administrador: ')).trim();
  const email = (await rl.question('E-mail: ')).trim().toLowerCase();
  const password = await rl.question('Senha: ');

  if (!name || name.length > 120) {
    throw new Error('Nome inválido. Informe até 120 caracteres.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
    throw new Error('E-mail inválido.');
  }

  if (password.length < 8 || password.length > 72) {
    throw new Error('A senha deve ter entre 8 e 72 caracteres.');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const adminExists = await client.query(
      `SELECT id FROM users WHERE role = 'admin' LIMIT 1`,
    );

    if (adminExists.rowCount && adminExists.rowCount > 0) {
      throw new Error('Já existe um administrador cadastrado.');
    }

    const emailExists = await client.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [email],
    );

    if (emailExists.rowCount && emailExists.rowCount > 0) {
      throw new Error('Este e-mail já está cadastrado.');
    }

    const employeeResult = await client.query(
      `INSERT INTO employees (name)
       VALUES ($1)
       RETURNING id`,
      [name],
    );

    const passwordHash = await bcrypt.hash(password, 10);

    const userResult = await client.query(
      `INSERT INTO users (
         employee_id,
         email,
         password_hash,
         role
       )
       VALUES ($1, $2, $3, 'admin')
       RETURNING id, email, role`,
      [employeeResult.rows[0].id, email, passwordHash],
    );

    await client.query('COMMIT');

    console.log('\nAdministrador criado com sucesso!');
    console.log(userResult.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error('\nErro ao criar administrador:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await pool.end();
  });