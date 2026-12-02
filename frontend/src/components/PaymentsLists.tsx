
import { useEffect, useState } from 'react';
import { getOrders, type Order } from '../services/orders';
import {
  createPayment,
  getOrderPayments,
  type Payment,
  type PaymentMethod,
} from '../services/payments';

function PaymentsList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState('');
  const [payments, setPayments] = useState<Payment[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [amount, setAmount] = useState('');
  const [amountReceived, setAmountReceived] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadOrders() {
    const data = await getOrders('ready');
    setOrders(data);
  }

  async function loadPayments(orderId: string) {
    const data = await getOrderPayments(orderId);
    setPayments(data);
  }

  useEffect(() => {
    loadOrders()
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSelectOrder(orderId: string) {
    setSelectedOrder(orderId);
    setPayments([]);
    setAmount('');
    setAmountReceived('');
    setMessage('');
    setError('');

    if (!orderId) return;

    try {
      await loadPayments(orderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao consultar pagamentos.');
    }
  }

  async function handlePayment(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      const input = {
        paymentMethod,
        amount: Number(amount),
        ...(paymentMethod === 'cash'
          ? { amountReceived: Number(amountReceived) }
          : {}),
      };

      await createPayment(selectedOrder, input);

      setMessage('Pagamento registrado com sucesso!');
      setAmount('');
      setAmountReceived('');

      await Promise.all([
        loadPayments(selectedOrder),
        loadOrders(),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar pagamento.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Carregando pagamentos...</p>;

  const selectedOrderData = orders.find((order) => order.id === selectedOrder);

  const totalPaid = payments
    .filter((payment) => payment.status === 'approved')
    .reduce((total, payment) => total + Number(payment.amount), 0);

  const remaining = selectedOrderData
    ? Math.max(0, Number(selectedOrderData.total) - totalPaid)
    : 0;

  return (
    <section>
      <h2>Pagamentos</h2>

      <div>
        <label htmlFor="payment-order">Pedido pronto</label>
        <select
          id="payment-order"
          value={selectedOrder}
          onChange={(event) => handleSelectOrder(event.target.value)}
        >
          <option value="">Selecione um pedido</option>
          {orders.map((order) => (
            <option key={order.id} value={order.id}>
              Pedido #{order.daily_number} — R$ {Number(order.total).toFixed(2)}
            </option>
          ))}
        </select>
      </div>

      {selectedOrderData && (
        <>
          <p>
            Total do pedido: R$ {Number(selectedOrderData.total).toFixed(2)}
          </p>
          <p>
            Total pago: R$ {totalPaid.toFixed(2)}
          </p>
          <p>
            Valor restante: R$ {remaining.toFixed(2)}
          </p>

          <h3>Registrar pagamento</h3>

          {remaining > 0 ? (
            <form onSubmit={handlePayment}>
              <div>
                <label htmlFor="payment-method">Forma de pagamento</label>
                <select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(event) =>
                    setPaymentMethod(event.target.value as PaymentMethod)
                  }
                >
                  <option value="pix">Pix</option>
                  <option value="card">Cartão</option>
                  <option value="cash">Dinheiro</option>
                </select>
              </div>

              <div>
                <label htmlFor="payment-amount">Valor do pagamento</label>
                <input
                  id="payment-amount"
                  type="number"
                  min="0.01"
                  max={remaining}
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                />
              </div>

              {paymentMethod === 'cash' && (
                <div>
                  <label htmlFor="amount-received">Valor recebido</label>
                  <input
                    id="amount-received"
                    type="number"
                    min={amount || '0.01'}
                    step="0.01"
                    value={amountReceived}
                    onChange={(event) => setAmountReceived(event.target.value)}
                    required
                  />
                </div>
              )}

              <button type="submit" disabled={saving}>
                {saving ? 'Registrando...' : 'Registrar pagamento'}
              </button>
            </form>
          ) : (
            <p>Pedido totalmente pago.</p>
          )}

          <h3>Pagamentos registrados</h3>

          {payments.length === 0 ? (
            <p>Nenhum pagamento registrado.</p>
          ) : (
            <ul>
              {payments.map((payment) => (
                <li key={payment.id}>
                  {payment.payment_method} — R$ {Number(payment.amount).toFixed(2)}
                  {' — '}
                  {payment.status}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {error && <p>{error}</p>}
      {message && <p>{message}</p>}
    </section>
  );
}

export default PaymentsList;
