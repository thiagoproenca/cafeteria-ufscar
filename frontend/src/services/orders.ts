
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export type OrderStatus =
  | 'open'
  | 'in_preparation'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface OrderItemInput {
  productId: string;
  quantity: number;
  observations?: string;
}

export interface CreateOrderInput {
  origin: 'totem' | 'counter';
  serviceType: 'counter' | 'table';
  tableId?: string | null;
  items: OrderItemInput[];
}

export interface Order {
  id: string;
  daily_number: number;
  order_date: string;
  origin: 'totem' | 'counter';
  service_type: 'counter' | 'table';
  table_id: string | null;
  status: OrderStatus;
  created_by: string;
  total: number | string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number | string;
  is_cancelled: boolean;
  cancellation_reason: string | null;
  ingredients?: {
    ingredientId: string;
    ingredientName: string;
    unitCode: string;
    quantityPerUnit: number | string;
  }[];
  observations: string | null;
}

export interface OrderDetails extends Order {
  items: OrderItem[];
}

export interface Table {
  id: string;
  number: number;
  is_active: boolean;
  created_at: string;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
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

// Consultas

export async function getOrders(status?: OrderStatus): Promise<Order[]> {
  const query = status ? `?status=${status}` : '';
  return request<Order[]>(`/api/orders${query}`);
}

export async function getOrder(id: string): Promise<OrderDetails> {
  return request<OrderDetails>(`/api/orders/${id}`);
}

export async function getTables(): Promise<Table[]> {
  return request<Table[]>('/api/orders/tables');
}

// Criação de pedidos

export async function createOrder(
  input: CreateOrderInput,
): Promise<{ order: Order; items: OrderItem[] }> {
  return request('/api/orders', {
    method: 'POST',
    body: input,
  });
}

export async function createTotemOrder(
  input: Omit<CreateOrderInput, 'origin'>,
): Promise<{ order: Order; items: OrderItem[] }> {
  const response = await fetch(`${API_URL}/api/totem/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || 'Erro ao criar pedido no Totem.',
    );
  }

  return data as { order: Order; items: OrderItem[] };
}

// Gerenciamento de itens

export async function addOrderItem(
  orderId: string,
  productId: string,
  quantity: number,
  observations?: string,
): Promise<OrderItem> {
  return request(`/api/orders/${orderId}/items`, {
    method: 'POST',
    body: { productId, quantity, observations },
  });
}

export async function updateOrderItemQuantity(
  orderId: string,
  itemId: string,
  quantity: number,
  observations?: string | null,
): Promise<OrderItem> {
  return request(`/api/orders/${orderId}/items/${itemId}`, {
    method: 'PUT',
    body: { quantity, observations },
  });
}

export async function cancelOrderItem(
  itemId: string,
  reason: string,
): Promise<OrderItem> {
  return request(`/api/orders/items/${itemId}/cancel`, {
    method: 'PATCH',
    body: { reason },
  });
}

// Atualização e cancelamento de pedidos

export async function updateOrderStatus(
  orderId: string,
  status: 'in_preparation' | 'ready',
): Promise<Order> {
  return request(`/api/orders/${orderId}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export async function cancelOrder(
  orderId: string,
  reason: string,
): Promise<Order> {
  return request(`/api/orders/${orderId}/cancel`, {
    method: 'PATCH',
    body: { reason },
  });
}
