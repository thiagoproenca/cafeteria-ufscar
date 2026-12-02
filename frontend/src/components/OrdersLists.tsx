
import { useEffect, useState } from 'react';
import { getProducts, type Product } from '../services/products';
import {
  createOrder,
  getOrders,
  getTables,
  type Order,
  type Table,
} from '../services/orders';

function OrdersList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [tables, setTables] = useState<Table[]>([]);

  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [serviceType, setServiceType] = useState<'counter' | 'table'>('counter');
  const [tableId, setTableId] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    const [ordersData, productsData, tablesData] = await Promise.all([
      getOrders(),
      getProducts(),
      getTables(),
    ]);

    setOrders(ordersData);
    setProducts(productsData.filter((product) => product.is_active));
    setTables(tablesData.filter((table) => table.is_active));
  }

  useEffect(() => {
    loadData()
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleCreateOrder(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      await createOrder({
        origin: 'counter',
        serviceType,
        tableId: serviceType === 'table' ? tableId : null,
        items: [{ productId, quantity }],
      });

      setMessage('Pedido criado com sucesso!');
      setProductId('');
      setQuantity(1);
      setServiceType('counter');
      setTableId('');

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar pedido.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Carregando pedidos...</p>;

  return (
    <section>
      <h2>Pedidos</h2>

      <h3>Novo pedido</h3>

      <form onSubmit={handleCreateOrder}>
        <div>
          <label htmlFor="order-product">Produto</label>
          <select
            id="order-product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            required
          >
            <option value="">Selecione um produto</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} — R$ {Number(product.price).toFixed(2)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="order-quantity">Quantidade</label>
          <input
            id="order-quantity"
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value))}
            required
          />
        </div>

        <div>
          <label htmlFor="service-type">Tipo de atendimento</label>
          <select
            id="service-type"
            value={serviceType}
            onChange={(event) => setServiceType(event.target.value as 'counter' | 'table')}
          >
            <option value="counter">Balcão</option>
            <option value="table">Mesa</option>
          </select>
        </div>

        {serviceType === 'table' && (
          <div>
            <label htmlFor="order-table">Mesa</label>
            <select
              id="order-table"
              value={tableId}
              onChange={(event) => setTableId(event.target.value)}
              required
            >
              <option value="">Selecione uma mesa</option>
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  Mesa {table.number}
                </option>
              ))}
            </select>
          </div>
        )}

        <button type="submit" disabled={saving || !productId}>
          {saving ? 'Criando...' : 'Criar pedido'}
        </button>
      </form>

      {error && <p>{error}</p>}
      {message && <p>{message}</p>}

      <h3>Pedidos registrados</h3>

      {orders.length === 0 ? (
        <p>Nenhum pedido registrado.</p>
      ) : (
        <ul>
          {orders.map((order) => (
            <li key={order.id}>
              <strong>Pedido #{order.daily_number}</strong>
              {' — '}
              {order.service_type === 'table' ? 'Mesa' : 'Balcão'}
              {' — '}
              Status: {order.status}
              {' — '}
              Total: R$ {Number(order.total).toFixed(2).replace('.', ',')}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default OrdersList;
