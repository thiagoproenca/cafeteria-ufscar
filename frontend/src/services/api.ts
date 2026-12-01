const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface HealthResponse {
  status: string;
  message: string;
}

export async function getApiHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/health`);

  if (!response.ok) {
    throw new Error('Erro ao conectar com a API.');
  }

  return response.json() as Promise<HealthResponse>;
}
