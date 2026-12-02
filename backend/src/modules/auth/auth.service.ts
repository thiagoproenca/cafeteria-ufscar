import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import {
  findUserByEmail,
  findUserById,
} from './auth.repository.js';

export class AuthError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
    this.name = 'AuthError';
  }
}

interface LoginInput {
  email: string;
  password: string;
}

export async function login(input: LoginInput) {
  if (
    !input.email ||
    typeof input.email !== 'string' ||
    !input.password ||
    typeof input.password !== 'string'
  ) {
    throw new AuthError('E-mail e senha são obrigatórios.', 400);
  }

  const email = input.email.trim().toLowerCase();

  const user = await findUserByEmail(email);

  if (!user) {
    throw new AuthError('E-mail ou senha inválidos.', 401);
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.password_hash,
  );

  if (!passwordMatches) {
    throw new AuthError('E-mail ou senha inválidos.', 401);
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET não foi configurada.');
  }

  const token = jwt.sign(
    {
      userId: user.id,
      employeeId: user.employee_id,
      role: user.role,
    },
    secret,
    { expiresIn: '8h' },
  );

  return {
    token,
    user: {
      id: user.id,
      employeeId: user.employee_id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function getCurrentUser(userId: string) {
  const user = await findUserById(userId);

  if (!user) {
    throw new AuthError('Usuário não encontrado ou inativo.', 401);
  }

  return {
    id: user.id,
    employeeId: user.employee_id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}