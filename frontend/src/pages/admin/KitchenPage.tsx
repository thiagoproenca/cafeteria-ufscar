import { useState } from 'react';
import { Badge, Button, ErrorBox, Loading } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import { fetchOrders, fetchTablesSafe, whereLabel } from '../../hooks/orders';
import { updateOrderStatus, type OrderStatus } from '../../services/orders';
import { errMsg, timeOf } from '../../lib/format';
import { STATUS_LABEL } from '../../lib/labels';

const COLS: { status: OrderStatus; next?: 'in_preparation' | 'ready'; cta?: string }[] = [
  { status: 'open', next: 'in_preparation', cta: 'Iniciar preparo' },
  { status: 'in_preparation', next: 'ready', cta: 'Marcar pronto' },
  { status: 'ready' },
];

export default function KitchenPage() {
  const orders = usePolling(() => fetchOrders('active'), 8000);
  const tables = usePolling(fetchTablesSafe);
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');

  async function advance(id: string, status: 'in_preparation' | 'ready') {
    setBusyId(id); setActionError('');
    try { await updateOrderStatus(id, status); await orders.reload(); }
    catch (e) { setActionError(errMsg(e)); }
    finally { setBusyId(''); }
  }

  const live = orders.data ?? [];
  return (
    <>
      <div className="page-head"><h1>Cozinha</h1></div>
      {actionError && <div className="err" role="alert" style={{ marginBottom: 16 }}>{actionError}</div>}
      {orders.loading && <Loading label="Carregando pedidos…" />}
      {orders.error && <ErrorBox message={orders.error} onRetry={orders.reload} />}
      <div className="kanban">
        {COLS.map((c) => {
          const items = live.filter((o) => o.status === c.status);
          return (
            <section className="col" key={c.status}>
              <div className="col-head"><h2>{STATUS_LABEL[c.status]}</h2><Badge>{String(items.length)}</Badge></div>
              {items.length === 0 && <p className="muted" style={{ padding: 8 }}>Nada por aqui.</p>}
              {items.map((o) => (
                <article className="card" key={o.id}>
                  <div className="card-head">
                    <h3>#{o.daily_number} · {whereLabel(o, tables.data ?? [])}</h3>
                    <span className="muted">{timeOf(o.created_at)}</span>
                  </div>
                  <ul>
                    {o.items.filter((i) => !i.is_cancelled).map((i) => (
                      <li key={i.id}>{i.quantity}× {i.product_name}{i.observations && <em> — {i.observations}</em>}</li>
                    ))}
                  </ul>
                  {c.next && c.cta && (
                    <Button size="sm" disabled={busyId === o.id} onClick={() => advance(o.id, c.next!)}>{c.cta}</Button>)}
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}
