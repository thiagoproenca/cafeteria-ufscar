
import { useEffect, useState } from 'react';
import {
  getOrders,
  updateOrderStatus,
  type Order,
} from '../services/orders';

function KitchenOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');

  async function loadOrders() {
    const data = await getOrders('in_preparation');
    setOrders(data);
  }

  useEffect(() => {
    loadOrders()
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : 'Erro ao carregar pedidos.',
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleMarkReady(orderId: string) {
    setError('');
    setUpdatingId(orderId);

    try {
      await updateOrderStatus(orderId, 'ready');
      await loadOrders();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao atualizar pedido.',
      );
    } finally {
      setUpdatingId('');
    }
  }

  if (loading) return <p>Carregando pedidos da cozinha...</p>;

  return (
    <section>
      <h2>Pedidos em preparação</h2>

      {error && <p>{error}</p>}

      {orders.length === 0 ? (
        <p>Nenhum pedido em preparação.</p>
      ) : (
        <ul>
          {orders.map((order) => (
            <li key={order.id}>
              <strong>Pedido #{order.daily_number}</strong>
              {' — '}
              {order.service_type === 'table'
                ? 'Mesa'
                : 'Balcão'}
              {' — '}
              Total: R$ {Number(order.total).toFixed(2).replace('.', ',')}

              <button
                type="button"
                disabled={updatingId === order.id}
                onClick={() => handleMarkReady(order.id)}
              >
                {updatingId === order.id ? 'Atualizando...' : 'Marcar como pronto'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default KitchenOrders;
