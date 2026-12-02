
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

interface ProductsResponse {
  data: Product[];
}

async function authenticatedFetch(path: string): Promise<Response> {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Sessão não encontrada.');
  }

  return fetch(`${API_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getProducts(): Promise<Product[]> {
  const response = await authenticatedFetch('/api/products');
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Erro ao carregar produtos.');
  }

  return (result as ProductsResponse).data;
}
