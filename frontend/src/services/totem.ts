import { http } from './http';
import type { Product } from './products';
import type { Table } from './orders';

// Rotas públicas: o totem não envia token de autenticação.
export async function getTotemProducts(): Promise<Product[]> {
  const res = await http<{ data?: Product[] } | Product[]>('/api/totem/products', { auth: false });
  const list = Array.isArray(res) ? res : (res?.data ?? []);
  return list.filter((p) => p.is_active);
}

export async function getTotemTables(): Promise<Table[]> {
  const res = await http<{ data?: Table[] } | Table[]>('/api/totem/tables', { auth: false });
  const list = Array.isArray(res) ? res : (res?.data ?? []);
  return list.filter((t) => t.is_active);
}