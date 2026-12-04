import { useEffect, useState } from 'react';
import { Button, Badge, Modal, Segmented } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import { listPayments, submitPayment } from '../../services/checkout';
import type { OrderDetails } from '../../services/orders';
import type { PaymentMethod } from '../../services/payments';
import { brl, errMsg, moneyInput, num, parseMoney, round2 } from '../../lib/format';
import { METHOD_LABEL } from '../../lib/labels';

/** REQ-FN-01 / REQ-FN-02: vários métodos, validação do total, troco e tratamento de recusa. */
export default function PaymentModal({ order, onClose, onDone }: {
  order: OrderDetails; onClose: () => void; onDone: () => void;
}) {
  const payments = usePolling(() => listPayments(order.id));
  const total = num(order.total);
  const rows = payments.data ?? [];
  const approved = rows.filter((p) => p.status === 'approved');
  const paid = round2(approved.reduce((s, p) => s + num(p.amount), 0));
  const remaining = Math.max(0, round2(total - paid));
  const change = round2(approved.reduce((s, p) => s + Math.max(0, num(p.amount_received) - num(p.amount)), 0));

  const [cardLast4, setCardLast4] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [value, setValue] = useState(moneyInput(total));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  // Depois de carregar os pagamentos já feitos, sugere o valor restante.
  useEffect(() => {
    if (!payments.loading) setValue(moneyInput(remaining));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments.loading]);

  const typed = parseMoney(value);
  const isCash = method === 'cash';
  const previewChange = isCash && typed > remaining ? round2(typed - remaining) : 0;

  async function pay() {
    setError('');
    if (typed <= 0) return setError('Informe um valor maior que zero.');
    if (!isCash && typed > remaining) return setError(`O valor não pode passar do restante (${brl(remaining)}).`);

    if (method === 'card' && !/^\d{4}$/.test(cardLast4)) {
      return setError('Informe os quatro últimos dígitos do cartão.');
    }

    const applied = isCash ? Math.min(typed, remaining) : typed;
    setBusy(true);
    try {
      const out = await submitPayment(order.id, {
        paymentMethod: method,
        amount: applied,
        ...(isCash ? { amountReceived: typed } : {}),
        ...(method === 'card' ? { cardLast4 } : {}),
      });
      await payments.reload();
      if (out.payment.status === 'failed') {
        setError('Pagamento recusado. Tente outro método ou outro valor.');
      } else {
        setValue(moneyInput(out.remaining));
        if (out.orderStatus === 'completed') setCompleted(true);
      }
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const done = completed || (remaining === 0 && approved.length > 0);

  return (
    <Modal title={`Pagamento · pedido #${order.daily_number}`} onClose={done ? onDone : onClose}
      footer={done ? <Button block onClick={onDone}>Concluir</Button> : <Button variant="secondary" onClick={onClose}>Fechar</Button>}>
      <div className="stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div><span className="muted">Total</span><h1>{brl(total)}</h1></div>
          <div style={{ textAlign: 'right' }}><span className="muted">Restante</span><h1>{brl(remaining)}</h1></div>
        </div>

        {rows.length > 0 && (
          <div className="pay-lines">
            {rows.map((p) => (
              <div className="line" key={p.id}>
                <div>
                  <strong>{METHOD_LABEL[p.payment_method]}</strong>{' '}
                  <Badge tone={p.status === 'approved' ? 'green' : p.status === 'failed' ? 'red' : 'amber'}>
                    {p.status === 'approved' ? 'Aprovado' : p.status === 'failed' ? 'Recusado' : 'Pendente'}</Badge>
                  {p.payment_method === 'cash' && p.amount_received != null && (
                    <small>Recebido {brl(p.amount_received)}</small>)}
                </div>
                <strong>{brl(p.amount)}</strong>
              </div>
            ))}
          </div>
        )}

        {done ? (
          <div className="ok">Conta paga e pedido concluído.{change > 0 && ` Devolva ${brl(change)} de troco.`}</div>
        ) : (
          <>
            <Segmented value={method} onChange={(m) => { setMethod(m); setError(''); }}
              options={(Object.keys(METHOD_LABEL) as PaymentMethod[]).map((m) => ({ value: m, label: METHOD_LABEL[m] }))} />
            <label className="field">
              <span>{isCash ? 'Valor recebido (R$)' : 'Valor a cobrar (R$)'}</span>
              <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
            </label>
            {method === 'card' && (
              <label className="field">
                <span>Quatro últimos dígitos do cartão</span>
                <input
                  inputMode="numeric"
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) =>
                    setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                  placeholder="Ex.: 4242"
                />
              </label>
            )}
            {previewChange > 0 && <div className="ok">Troco: {brl(previewChange)}</div>}
            {error && <div className="err" role="alert">{error}</div>}
            <Button block disabled={busy || remaining === 0} onClick={pay}>
              {busy ? 'Processando…' : `Registrar ${METHOD_LABEL[method].toLowerCase()}`}
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
