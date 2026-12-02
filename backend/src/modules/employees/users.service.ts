import bcrypt from 'bcrypt';
import {
  findEmployeeForUser,
  findUserByEmail,
  findUserByEmployeeId,
  insertUser,
} from './users.repository.js';

export class UserError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
    this.name = 'UserError';
  }
}

type UserRole = 'admin' | 'attendant' | 'kitchen';

interface CreateUserInput {
  employeeId: string;
  email: string;
  password: string;
  role: UserRole;
}

export async function createUser(input: CreateUserInput) {
  if (
    !input.employeeId ||
    !input.email ||
    !input.password ||
    !input.role
  ) {
    throw new UserError('Todos os campos são obrigatórios.', 400);
  }

  if (
    typeof input.employeeId !== 'string' ||
    typeof input.email !== 'string' ||
    typeof input.password !== 'string' ||
    typeof input.role !== 'string'
  ) {
    throw new UserError('Dados inválidos.', 400);
  }

  const email = input.email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
    throw new UserError('E-mail inválido.', 400);
  }

  if (input.password.length < 8) {
    throw new UserError('A senha deve ter pelo menos 8 caracteres.', 400);
  }

  if (input.password.length > 72) {
    throw new UserError('A senha deve ter no máximo 72 caracteres.', 400);
  }

  const validRoles: UserRole[] = ['admin', 'attendant', 'kitchen'];

  if (!validRoles.includes(input.role)) {
    throw new UserError('Perfil de usuário inválido.', 400);
  }

  const employee = await findEmployeeForUser(input.employeeId);

  if (!employee) {
    throw new UserError('Funcionário não encontrado.', 404);
  }

  if (!employee.is_active) {
    throw new UserError('Não é possível criar conta para funcionário inativo.', 400);
  }

  const existingEmployeeUser = await findUserByEmployeeId(input.employeeId);

  if (existingEmployeeUser) {
    throw new UserError('Este funcionário já possui uma conta.', 409);
  }

  const existingEmail = await findUserByEmail(email);

  if (existingEmail) {
    throw new UserError('Este e-mail já está cadastrado.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    return await insertUser({
      employeeId: input.employeeId,
      email,
      passwordHash,
      role: input.role,
    });
  } catch (error) {
    // As restrições UNIQUE do banco também protegem contra cadastros simultâneos.
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new UserError('Funcionário ou e-mail já possui uma conta.', 409);
    }

    throw error;
  }
}