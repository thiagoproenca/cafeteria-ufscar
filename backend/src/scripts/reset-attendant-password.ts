import 'dotenv/config';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { pool } from '../config/database.js';

const email = 'atendente@teste.com';

async function resetPassword() {
  // Gera uma senha temporária aleatória.
  const temporaryPassword = randomBytes(18).toString('base64url');
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);

  const result = await pool.query(
    `UPDATE users
     SET password_hash = $1,
         updated_at = NOW()
     WHERE LOWER(email) = LOWER($2)
     RETURNING email, role, is_active`,
    [passwordHash, email],
  );

  if (result.rowCount !== 1) {
    throw new Error('Usuário não encontrado ou resultado inesperado.');
  }

  const user = result.rows[0];

  if (user.role !== 'attendant' || !user.is_active) {
    throw new Error('A conta não é um atendente ativo.');
  }

  console.log('\nSenha redefinida com sucesso!');
  console.log('E-mail:', user.email);
  console.log('Perfil:', user.role);
  console.log('Senha temporária:', temporaryPassword);
}

resetPassword()
  .catch((error) => {
    console.error('Erro ao redefinir senha:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
