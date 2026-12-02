
import { useEffect, useState } from 'react';
import {
  activateProduct,
  createProduct,
  deactivateProduct,
  getProducts,
  updateProduct,
  type Product,
  type ProductInput,
} from '../services/products';

const emptyForm: ProductInput = {
  name: '',
  description: '',
  price: 0,
};

function ProductsLists() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadProducts() {
    const data = await getProducts();
    setProducts(data);
  }

  useEffect(() => {
    loadProducts()
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar produtos.');
      })
      .finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description ?? '',
      price: Number(product.price),
    });
    setError('');
    setMessage('');
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      const input = {
        ...form,
        name: form.name.trim(),
        description: form.description?.trim() || null,
        price: Number(form.price),
      };

      if (editingId) {
        await updateProduct(editingId, input);
        setMessage('Produto atualizado com sucesso.');
      } else {
        await createProduct(input);
        setMessage('Produto cadastrado com sucesso.');
      }

      resetForm();
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    } finally {
      setSaving(false);
    }
  }

  async function handleActivation(product: Product) {
    setError('');
    setMessage('');

    try {
      if (product.is_active) {
        await deactivateProduct(product.id);
        setMessage('Produto inativado com sucesso.');
      } else {
        await activateProduct(product.id);
        setMessage('Produto reativado com sucesso.');
      }

      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar situação do produto.');
    }
  }

  if (loading) return <p>Carregando produtos...</p>;

  return (
    <section>
      <h2>Gerenciamento de produtos</h2>

      <form onSubmit={handleSubmit}>
        <h3>{editingId ? 'Editar produto' : 'Cadastrar produto'}</h3>

        <div>
          <label htmlFor="product-name">Nome</label>
          <input
            id="product-name"
            value={form.name}
            onChange={(event) =>
              setForm({ ...form, name: event.target.value })
            }
            maxLength={120}
            required
          />
        </div>

        <div>
          <label htmlFor="product-description">Descrição</label>
          <textarea
            id="product-description"
            value={form.description ?? ''}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
          />
        </div>

        <div>
          <label htmlFor="product-price">Preço</label>
          <input
            id="product-price"
            type="number"
            min="0.01"
            step="0.01"
            value={form.price || ''}
            onChange={(event) =>
              setForm({ ...form, price: Number(event.target.value) })
            }
            required
          />
        </div>

        <button type="submit" disabled={saving}>
          {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Cadastrar produto'}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm}>
            Cancelar edição
          </button>
        )}
      </form>

      <h3>Produtos cadastrados</h3>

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

              <div>
                <button
                  type="button"
                  onClick={() => handleEdit(product)}
                  disabled={!product.is_active}
                >
                  Editar
                </button>

                <button
                  type="button"
                  onClick={() => handleActivation(product)}
                >
                  {product.is_active ? 'Inativar' : 'Reativar'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && <p>{error}</p>}
      {message && <p>{message}</p>}
    </section>
  );
}

export default ProductsLists;
