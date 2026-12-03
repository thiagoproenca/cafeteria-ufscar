import { getOrder, getOrders, getTables, type OrderDetails, type OrderStatus, type Table } from '../services/orders';
import { isToday } from '../lib/format';

export type OrderFilter = 'active' | OrderStatus;

/** A listagem não traz itens; buscamos o detalhe de cada pedido exibido. */
export async function fetchOrders(filter: OrderFilter): Promise<OrderDetails[]> {
  const statuses: OrderStatus[] = filter === 'active' ? ['open', 'in_preparation', 'ready'] : [filter];
  let list = (await Promise.all(statuses.map((s) => getOrders(s)))).flat();
  if (filter === 'completed' || filter === 'cancelled') list = list.filter((o) => isToday(o.created_at));
  list.sort((a, b) => a.created_at.localeCompare(b.created_at));
  return Promise.all(list.slice(-60).map((o) => getOrder(o.id)));
}

/** A cozinha não tem acesso às mesas; nesse caso mostramos só "Mesa". */
export const fetchTablesSafe = (): Promise<Table[]> => getTables().catch(() => []);

export function whereLabel(o: { service_type: string; table_id: string | null }, tables: Table[]) {
  if (o.service_type !== 'table') return 'Balcão';
  const t = tables.find((x) => x.id === o.table_id);
  return t ? `Mesa ${t.number}` : 'Mesa';
}
