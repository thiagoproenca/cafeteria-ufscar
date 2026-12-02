const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface AuthUser {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: 'admin' | 'attendant' | 'kitchen';
}

interface LoginResponse {
  token: string;
  user: AuthUser;
}

export async function login(email: string, password: string) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Erro ao realizar login.');
  }

  localStorage.setItem('token', data.token);

  return data as LoginResponse;
}

export function logout() {
  localStorage.removeItem('token');
}

export async function getCurrentUser(): Promise<AuthUser> {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Sessão não encontrada.');
  }

  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    logout();
    throw new Error(data.error || 'Sessão inválida.');
  }

  return data.user as AuthUser;
}
