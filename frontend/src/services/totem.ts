import { http } from './http';
import type { Product } from './products';
import type { Table } from './orders';

// Rotas públicas (ver backend-patch/): o totem não tem token.
export async function getTotemProducts(): Promise<Product[]> {
  const res = await http<{ data: Product[] }>('/api/totem/products', { auth: false });
  return res.data.filter((p) => p.is_active);
}

export async function getTotemTables(): Promise<Table[]> {
  const res = await http<Table[]>('/api/totem/tables', { auth: false });
  return res.filter((t) => t.is_active);
}
