
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export type PaymentMethod = 'cash' | 'pix' | 'card';

export interface CreatePaymentInput {
  paymentMethod: PaymentMethod;
  amount: number;
  amountReceived?: number;
  cardLast4?: string;
}

export interface Payment {
  id: string;
  order_id: string;
  payment_method: PaymentMethod;
  amount: number | string;
  amount_received?: number | string | null;
  status: string;
  gateway_reference?: string | null;
  created_at: string;
  [key: string]: unknown;
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
  } = {},
): Promise<T> {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Sessão não encontrada.');
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body !== undefined
        ? { 'Content-Type': 'application/json' }
        : {}),
    },
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || 'Erro ao comunicar com o servidor.',
    );
  }

  return data as T;
}

export async function getOrderPayments(orderId: string): Promise<Payment[]> {
  return request<Payment[]>(`/api/payments/orders/${orderId}`);
}

export async function createPayment(
  orderId: string,
  input: CreatePaymentInput,
): Promise<Payment> {
  return request<Payment>(`/api/payments/orders/${orderId}`, {
    method: 'POST',
    body: input,
  });
}
