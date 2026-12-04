import { useState } from 'react';
import { Catalog, useCart } from '../../components/Catalog';
import { Destination, type ServiceType } from '../../components/Destination';
import { Button, ErrorBox, Loading, Modal, Stepper } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import { getProducts } from '../../services/products';
import {
  addOrderItem, cancelOrderItem, createOrder, getTables, updateOrderItemQuantity, type OrderDetails,
} from '../../services/orders';
import { brl, errMsg, num } from '../../lib/format';
import { whereLabel } from '../../hooks/orders';

interface Draft {
  key: string;
  itemId?: string;
  productId: string;
  name: string;
  price: number;
  qty: number;
  original: number;
  observations?: string | null;
}

/** Criação (sem `order`) e edição de pedido em aberto (REQ-OP-01). */
export default function OrderEditor({ order, onClose, onSaved }: {
  order?: OrderDetails; onClose: () => void; onSaved: () => void;
}) {
  const productsQ = usePolling(async () => (await getProducts()).filter((p) => p.is_active));
  const tablesQ = usePolling(() => getTables().catch(() => []));
  const products = productsQ.data ?? [];
  const tables = tablesQ.data ?? [];

  const cart = useCart(products);
  const [serviceType, setServiceType] = useState<ServiceType>('counter');
  const [tableId, setTableId] = useState('');
  const [draft, setDraft] = useState<Draft[]>(() => (order?.items ?? []).filter((i) => !i.is_cancelled).map((i) => ({
    key: i.id, itemId: i.id, productId: i.product_id, name: i.product_name,
    price: num(i.unit_price), qty: i.quantity, original: i.quantity, observations: i.observations,
  })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const editing = !!order;
  const visible = draft.filter((d) => d.qty > 0);
  const qtyByProduct: Record<string, number> = {};
  draft.forEach((d) => { qtyByProduct[d.productId] = (qtyByProduct[d.productId] ?? 0) + d.qty; });

  function addProduct(productId: string) {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    setDraft((prev) => {
      const idx = prev.findIndex((d) => d.productId === productId);
      if (idx >= 0) return prev.map((d, i) => (i === idx ? { ...d, qty: d.qty + 1 } : d));
      return [...prev, { key: `new:${productId}`, productId, name: p.name, price: num(p.price), qty: 1, original: 0 }];
    });
  }
  const setQty = (key: string, delta: number) =>
    setDraft((prev) => prev.map((d) => (d.key === key ? { ...d, qty: Math.max(0, d.qty + delta) } : d)));
  function removeProduct(productId: string) {
    const target = [...draft].reverse().find((d) => d.productId === productId && d.qty > 0);
    if (target) setQty(target.key, -1);
  }

  const total = editing ? visible.reduce((s, d) => s + d.price * d.qty, 0) : cart.total;
  const count = editing ? visible.reduce((s, d) => s + d.qty, 0) : cart.count;
  const invalid = count === 0 || (!editing && serviceType === 'table' && !tableId);

  async function save() {
    setBusy(true); setError('');
    try {
      if (!order) {
        await createOrder({
          origin: 'counter', serviceType, tableId: serviceType === 'table' ? tableId : null,
          items: cart.lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
        });
      } else {
        // Primeiro inclui e altera, depois cancela, para o pedido nunca ficar sem itens.
        try {
          for (const d of draft) {
            if (d.itemId && d.qty > 0 && d.qty !== d.original) await updateOrderItemQuantity(order.id, d.itemId, d.qty, d.observations);
            if (!d.itemId && d.qty > 0) await addOrderItem(order.id, d.productId, d.qty);
          }
          for (const d of draft) {
            if (d.itemId && d.qty === 0) await cancelOrderItem(d.itemId, 'Removido na edição do pedido');
          }
        } catch (e) { onSaved(); throw e; }
      }
      onSaved(); onClose();
    } catch (e) {
      setError(errMsg(e)); setBusy(false);
    }
  }

  return (
    <Modal wide title={order ? `Editar pedido #${order.daily_number}` : 'Novo pedido'} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button disabled={invalid || busy} onClick={save}>{busy ? 'Salvando…' : order ? 'Salvar alterações' : 'Criar pedido'}</Button></>}>
      {productsQ.loading ? <Loading label="Carregando cardápio…" /> : productsQ.error ? <ErrorBox message={productsQ.error} onRetry={productsQ.reload} /> : (
        <div className="editor">
          <div>
            <Catalog compact products={products}
              qty={editing ? qtyByProduct : cart.qty}
              onAdd={editing ? addProduct : cart.add}
              onRemove={editing ? removeProduct : cart.remove} />
          </div>
          <aside>
            {order
              ? <p className="muted">Local: <strong>{whereLabel(order, tables)}</strong> (não pode ser alterado)</p>
              : <Destination serviceType={serviceType} tableId={tableId} tables={tables} onChange={(s, t) => { setServiceType(s); setTableId(t); }} />}
            <div className="lines">
              {count === 0 && <p className="muted">Adicione itens do cardápio.</p>}
              {editing ? visible.map((d) => (
                <div className="line" key={d.key}>
                  <div><strong>{d.name}</strong><small>{brl(d.price * d.qty)}</small></div>
                  <Stepper value={d.qty} onInc={() => setQty(d.key, 1)} onDec={() => setQty(d.key, -1)} />
                </div>
              )) : cart.lines.map((l) => (
                <div className="line" key={l.product.id}>
                  <div><strong>{l.product.name}</strong><small>{brl(num(l.product.price) * l.quantity)}</small></div>
                  <Stepper value={l.quantity} onInc={() => cart.add(l.product.id)} onDec={() => cart.remove(l.product.id)} />
                </div>
              ))}
            </div>
            <div className="total-row"><span>Total</span><span>{brl(total)}</span></div>
            {error && <div className="err" role="alert">{error}</div>}
          </aside>
        </div>
      )}
    </Modal>
  );
}
