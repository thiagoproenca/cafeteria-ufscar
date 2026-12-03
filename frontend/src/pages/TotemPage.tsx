import { useState } from 'react';
import { Link } from '../router';
import { Catalog, useCart } from '../components/Catalog';
import { Destination, type ServiceType } from '../components/Destination';
import { Button, ErrorBox, Loading, Modal, Stepper } from '../components/ui';
import { usePolling } from '../hooks/usePolling';
import { createTotemOrder } from '../services/orders';
import { getTotemProducts, getTotemTables } from '../services/totem';
import { brl, errMsg, num } from '../lib/format';

export default function TotemPage() {
  const catalog = usePolling(getTotemProducts);
  const tablesQ = usePolling(() => getTotemTables().catch(() => []));
  const products = catalog.data ?? [];
  const tables = tablesQ.data ?? [];
  const cart = useCart(products);

  const [open, setOpen] = useState(false);
  const [serviceType, setServiceType] = useState<ServiceType>('counter');
  const [tableId, setTableId] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [doneNumber, setDoneNumber] = useState<number | null>(null);

  async function confirm() {
    setError(''); setSending(true);
    try {
      const { order } = await createTotemOrder({
        serviceType, tableId: serviceType === 'table' ? tableId : null,
        items: cart.lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      });
      cart.clear(); setOpen(false); setServiceType('counter'); setTableId('');
      setDoneNumber(order.daily_number);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSending(false);
    }
  }

  if (doneNumber !== null) {
    return (
      <main className="done">
        <p className="muted">Pedido enviado</p>
        <div className="num">{doneNumber}</div>
        <h2>Guarde este número</h2>
        <p className="muted">Pague no caixa. Chamamos você quando estiver pronto.</p>
        <div><Button onClick={() => setDoneNumber(null)}>Fazer outro pedido</Button></div>
      </main>
    );
  }

  return (
    <main className="totem">
      <header className="totem-top">
        <span className="brand">Cafeteria UFSCar</span>
        <Link to="/admin" className="muted">Área da equipe</Link>
      </header>
      <section className="totem-hero">
        <h1>O que vai ser hoje?</h1>
        <p>Escolha seus itens e confirme. O pagamento é feito no caixa.</p>
      </section>

      {catalog.loading && <Loading label="Carregando cardápio…" />}
      {catalog.error && <ErrorBox message={catalog.error} onRetry={catalog.reload} />}
      {!catalog.loading && !catalog.error && products.length === 0 && <p className="muted">O cardápio está vazio no momento.</p>}
      {products.length > 0 && <Catalog products={products} qty={cart.qty} onAdd={cart.add} onRemove={cart.remove} />}

      {cart.count > 0 && (
        <div className="cartbar">
          <Button onClick={() => setOpen(true)}>
            <span>Ver pedido · {cart.count} {cart.count === 1 ? 'item' : 'itens'}</span>
            <span>{brl(cart.total)}</span>
          </Button>
        </div>
      )}

      {open && (
        <Modal title="Seu pedido" onClose={() => setOpen(false)}
          footer={<Button block disabled={sending || cart.count === 0 || (serviceType === 'table' && !tableId)} onClick={confirm}>
            {sending ? 'Enviando…' : `Fazer pedido · ${brl(cart.total)}`}</Button>}>
          <div className="stack">
            <div className="lines">
              {cart.lines.map((l) => (
                <div className="line" key={l.product.id}>
                  <div><strong>{l.product.name}</strong><small>{brl(num(l.product.price) * l.quantity)}</small></div>
                  <Stepper value={l.quantity} onInc={() => cart.add(l.product.id)}
                    onDec={() => { cart.remove(l.product.id); if (cart.count === 1) setOpen(false); }} />
                </div>
              ))}
            </div>
            <div>
              <h3 style={{ marginBottom: 10 }}>Onde você está?</h3>
              <Destination serviceType={serviceType} tableId={tableId} tables={tables} onChange={(s, t) => { setServiceType(s); setTableId(t); }} />
            </div>
            <div className="total-row"><span>Total</span><span>{brl(cart.total)}</span></div>
            {error && <div className="err" role="alert">{error}</div>}
          </div>
        </Modal>
      )}
    </main>
  );
}
