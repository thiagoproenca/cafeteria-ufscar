
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface Ingredient {
  id: string;
  name: string;
  unit_code: string;
  unit_name: string;
  unit_dimension: string;
  current_quantity: number | string;
  minimum_quantity: number | string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface IngredientsResponse {
  data: Ingredient[];
}

export async function getIngredients(): Promise<Ingredient[]> {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Sessão não encontrada.');
  }

  const response = await fetch(`${API_URL}/api/inventory/ingredients`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Erro ao carregar estoque.');
  }

  return (result as IngredientsResponse).data;
}
