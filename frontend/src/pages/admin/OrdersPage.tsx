import { useState } from 'react';
import { Badge, Button, Empty, ErrorBox, Loading } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import { fetchOrders, fetchTablesSafe, whereLabel, type OrderFilter } from '../../hooks/orders';
import { cancelOrder, updateOrderStatus, type OrderDetails } from '../../services/orders';
import { brl, errMsg, timeOf } from '../../lib/format';
import { STATUS_LABEL, STATUS_TONE } from '../../lib/labels';
import type { Role } from '../../lib/rbac';
import OrderEditor from './OrderEditor';
import PaymentModal from './PaymentModal';
import CancelModal from './CancelModal';

const FILTERS: OrderFilter[] = ['active', 'open', 'in_preparation', 'ready', 'completed', 'cancelled'];

export default function OrdersPage({ role }: { role: Role }) {
  const [filter, setFilter] = useState<OrderFilter>('active');
  const orders = usePolling(() => fetchOrders(filter), 10000, [filter]);
  const tables = usePolling(fetchTablesSafe);
  const [editing, setEditing] = useState<OrderDetails | 'new' | null>(null);
  const [paying, setPaying] = useState<OrderDetails | null>(null);
  const [cancelling, setCancelling] = useState<OrderDetails | null>(null);
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');

  const list = [...(orders.data ?? [])].reverse();
  const canKitchenFlow = role === 'admin' || role === 'kitchen';

  async function advance(o: OrderDetails, status: 'in_preparation' | 'ready') {
    setBusyId(o.id); setActionError('');
    try { await updateOrderStatus(o.id, status); await orders.reload(); }
    catch (e) { setActionError(errMsg(e)); }
    finally { setBusyId(''); }
  }

  return (
    <>
      <div className="page-head">
        <h1>Pedidos</h1>
        <Button onClick={() => setEditing('new')}>Novo pedido</Button>
      </div>
      <div className="chips">
        {FILTERS.map((f) => (
          <button key={f} type="button" className={`chip ${f === filter ? 'on' : ''}`} onClick={() => setFilter(f)}>
            {f === 'active' ? 'Ativos' : STATUS_LABEL[f]}
          </button>
        ))}
      </div>

      {actionError && <div className="err" role="alert" style={{ marginBottom: 16 }}>{actionError}</div>}
      {orders.loading && <Loading label="Carregando pedidos…" />}
      {orders.error && <ErrorBox message={orders.error} onRetry={orders.reload} />}
      {!orders.loading && !orders.error && list.length === 0 && (
        <Empty title="Nenhum pedido aqui" hint="Crie um pedido no PDV ou aguarde pedidos do totem." />
      )}

      <div className="cards">
        {list.map((o) => (
          <article className="card" key={o.id}>
            <div className="card-head">
              <div>
                <h3>#{o.daily_number} · {whereLabel(o, tables.data ?? [])}</h3>
                <span className="muted">{timeOf(o.created_at)} · {o.origin === 'totem' ? 'Totem' : 'Balcão'}</span>
              </div>
              <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge>
            </div>
            <ul>
              {o.items.map((i) => (
                <li key={i.id} className={i.is_cancelled ? 'struck' : ''}>
                  {i.quantity}× {i.product_name}{i.observations && <em> — {i.observations}</em>}
                </li>
              ))}
            </ul>
            <div className="card-foot"><span>Total</span><span>{brl(o.total)}</span></div>
            <div className="actions">
              {o.status === 'open' && canKitchenFlow && (
                <Button size="sm" disabled={busyId === o.id} onClick={() => advance(o, 'in_preparation')}>Iniciar preparo</Button>)}
              {o.status === 'in_preparation' && canKitchenFlow && (
                <Button size="sm" disabled={busyId === o.id} onClick={() => advance(o, 'ready')}>Marcar pronto</Button>)}
              {o.status === 'ready' && role !== 'kitchen' && (
                <Button size="sm" onClick={() => setPaying(o)}>Encerrar conta</Button>)}
              {o.status === 'open' && role !== 'kitchen' && (
                <Button size="sm" variant="secondary" onClick={() => setEditing(o)}>Editar</Button>)}
              {['open', 'in_preparation', 'ready'].includes(o.status) && role !== 'kitchen'
                && (o.status !== 'in_preparation' || role === 'admin') && (
                <Button size="sm" variant="danger" onClick={() => setCancelling(o)}>Cancelar</Button>)}
            </div>
          </article>
        ))}
      </div>

      {editing && <OrderEditor order={editing === 'new' ? undefined : editing}
        onClose={() => setEditing(null)} onSaved={() => void orders.reload()} />}
      {paying && <PaymentModal order={paying} onClose={() => { setPaying(null); void orders.reload(); }}
        onDone={() => { setPaying(null); void orders.reload(); }} />}
      {cancelling && <CancelModal title={`Cancelar pedido #${cancelling.daily_number}`}
        onClose={() => setCancelling(null)}
        onConfirm={async (reason) => { await cancelOrder(cancelling.id, reason); await orders.reload(); }} />}
    </>
  );
}
