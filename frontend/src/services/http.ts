export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Options { method?: string; body?: unknown; auth?: boolean }

/** Cliente único para os serviços novos. A API responde erros como { error } ou { message }. */
export async function http<T>(path: string, { method = 'GET', body, auth = true }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (auth) {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Sessão não encontrada.');
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || data?.message || 'Erro ao comunicar com o servidor.');
  }
  return data as T;
}
