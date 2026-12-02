
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductInput {
  name: string;
  description?: string | null;
  price: number;
}

interface ProductsResponse {
  data: Product[];
}

async function authenticatedFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Sessão não encontrada.');
  }

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
}

async function handleResponse<T>(response: Response): Promise<T> {
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Erro ao processar produto.');
  }

  return result as T;
}

export async function getProducts(): Promise<Product[]> {
  const response = await authenticatedFetch('/api/products');
  const result = await handleResponse<ProductsResponse>(response);

  return result.data;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const response = await authenticatedFetch('/api/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  return handleResponse<Product>(response);
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>,
): Promise<Product> {
  const response = await authenticatedFetch(`/api/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

  return handleResponse<Product>(response);
}

export async function deactivateProduct(id: string): Promise<void> {
  const response = await authenticatedFetch(`/api/products/${id}/deactivate`, {
    method: 'PATCH',
  });

  await handleResponse<unknown>(response);
}

export async function activateProduct(id: string): Promise<void> {
  const response = await authenticatedFetch(`/api/products/${id}/activate`, {
    method: 'PATCH',
  });

  await handleResponse<unknown>(response);
}
