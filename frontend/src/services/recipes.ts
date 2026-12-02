const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface RecipeIngredient {
  product_id: string;
  ingredient_id: string;
  ingredient_name: string;
  unit_code: string;
  unit_name: string;
  quantity: number;
  ingredient_is_active: boolean;
}

export interface RecipeIngredientInput {
  ingredientId: string;
  quantity: number;
}

interface RecipeResponse {
  data: RecipeIngredient[];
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
    throw new Error(result.message || 'Erro ao processar receita.');
  }

  return result as T;
}

export async function getProductRecipe(
  productId: string,
): Promise<RecipeIngredient[]> {
  const response = await authenticatedFetch(
    `/api/products/${productId}/recipe`,
  );

  const result = await handleResponse<RecipeResponse>(response);

  return result.data;
}

export async function updateProductRecipe(
  productId: string,
  ingredients: RecipeIngredientInput[],
): Promise<RecipeIngredient[]> {
  const response = await authenticatedFetch(
    `/api/products/${productId}/recipe`,
    {
      method: 'PUT',
      body: JSON.stringify({ ingredients }),
    },
  );

  const result = await handleResponse<RecipeResponse>(response);

  return result.data;
}
