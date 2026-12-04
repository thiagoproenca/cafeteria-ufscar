import 'dotenv/config';
import bcrypt from 'bcrypt';
import { pool } from '../config/database.js';

const testUsers = [
  {
    name: 'Administrador de Teste',
    email: 'admin@teste.com',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    name: 'Atendente de Teste',
    email: 'atendente@teste.com',
    password: 'Atendente@123',
    role: 'attendant',
  },
  {
    name: 'Cozinha de Teste',
    email: 'cozinha@teste.com',
    password: 'Cozinha@123',
    role: 'kitchen',
  },
] as const;

async function main() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `SELECT
        (SELECT COUNT(*) FROM employees) AS employees,
        (SELECT COUNT(*) FROM users) AS users`,
    );

    if (
      Number(existing.rows[0].employees) > 0 ||
      Number(existing.rows[0].users) > 0
    ) {
      throw new Error(
        'Já existem funcionários ou usuários cadastrados. Operação cancelada.',
      );
    }

    for (const user of testUsers) {
      const employee = await client.query(
        `INSERT INTO employees (name)
         VALUES ($1)
         RETURNING id`,
        [user.name],
      );

      const passwordHash = await bcrypt.hash(user.password, 10);

      await client.query(
        `INSERT INTO users (
          employee_id,
          email,
          password_hash,
          role
        )
        VALUES ($1, $2, $3, $4)`,
        [
          employee.rows[0].id,
          user.email,
          passwordHash,
          user.role,
        ],
      );

      console.log(`Usuário preparado: ${user.email} (${user.role})`);
    }

    await client.query('COMMIT');
    console.log('\nContas de teste criadas com sucesso!');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error('Erro ao criar usuários:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
