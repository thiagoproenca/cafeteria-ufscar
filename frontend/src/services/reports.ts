import { getOrder, getOrders, type Order, type OrderDetails } from './orders';

export type Period = 'day' | 'month';
export interface SalesData { orders: Order[]; details: OrderDetails[]; sampled: boolean }

const DETAIL_LIMIT = 150;

/**
 * A API ainda não tem endpoint de relatórios. Faturamento, ticket e horários saem da listagem
 * (que já traz total e data); "mais vendidos" usa os itens dos pedidos mais recentes do período.
 */
export async function loadSalesData(period: Period): Promise<SalesData> {
  const since = new Date();
  if (period === 'day') since.setDate(since.getDate() - 13); else since.setMonth(since.getMonth() - 2, 1);
  since.setHours(0, 0, 0, 0);

  const all = await getOrders('completed');
  const orders = all.filter((o) => new Date(o.created_at) >= since);
  const recent = orders.slice(0, DETAIL_LIMIT);

  const details: OrderDetails[] = [];
  for (let i = 0; i < recent.length; i += 8) {
    details.push(...(await Promise.all(recent.slice(i, i + 8).map((o) => getOrder(o.id)))));
  }
  return { orders, details, sampled: orders.length > recent.length };
}
