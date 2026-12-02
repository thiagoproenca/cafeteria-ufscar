
import { useEffect, useState } from 'react';
import { getProducts, type Product } from '../services/products';

function ProductsList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar produtos.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Carregando produtos...</p>;
  if (error) return <p>{error}</p>;

  return (
    <section>
      <h2>Produtos</h2>

      {products.length === 0 ? (
        <p>Nenhum produto cadastrado.</p>
      ) : (
        <ul>
          {products.map((product) => (
            <li key={product.id}>
              <strong>{product.name}</strong>
              {' — '}
              R$ {Number(product.price).toFixed(2).replace('.', ',')}
              {product.description && <p>{product.description}</p>}
              {!product.is_active && <span> (Inativo)</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ProductsList;
