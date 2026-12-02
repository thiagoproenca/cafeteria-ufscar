import { useEffect, useState } from 'react';
import { getProducts, type Product } from '../services/products';
import { getIngredients, type Ingredient } from '../services/inventory';
import {
  getProductRecipe,
  updateProductRecipe,
  type RecipeIngredientInput,
} from '../services/recipes';

interface RecipeRow {
  ingredientId: string;
  quantity: string;
}

function RecipesManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [rows, setRows] = useState<RecipeRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    Promise.all([getProducts(), getIngredients()])
      .then(([productData, ingredientData]) => {
        setProducts(productData);
        setIngredients(ingredientData.filter((item) => item.is_active));
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar dados.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSelectProduct(productId: string) {
    setSelectedProduct(productId);
    setRows([]);
    setError('');
    setMessage('');

    if (!productId) return;

    try {
      const recipe = await getProductRecipe(productId);

      setRows(
        recipe.map((item) => ({
          ingredientId: item.ingredient_id,
          quantity: String(item.quantity),
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar receita.');
    }
  }

  function addIngredient() {
    setRows([...rows, { ingredientId: '', quantity: '' }]);
  }

  function updateRow(index: number, field: keyof RecipeRow, value: string) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    );
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, rowIndex) => rowIndex !== index));
  }

  async function handleSave() {
    setError('');
    setMessage('');

    if (!selectedProduct) return;

    const ingredientIds = rows.map((row) => row.ingredientId);

    if (
      rows.some((row) => !row.ingredientId || !row.quantity.trim()) ||
      rows.some((row) => !Number.isFinite(Number(row.quantity)) || Number(row.quantity) <= 0) ||
      new Set(ingredientIds).size !== ingredientIds.length
    ) {
      setError('Revise os ingredientes, quantidades e possíveis duplicações.');
      return;
    }

    setSaving(true);

    try {
      const input: RecipeIngredientInput[] = rows.map((row) => ({
        ingredientId: row.ingredientId,
        quantity: Number(row.quantity),
      }));

      await updateProductRecipe(selectedProduct, input);

      setMessage('Receita atualizada com sucesso.');
      await handleSelectProduct(selectedProduct);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar receita.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Carregando receitas...</p>;

  const product = products.find((item) => item.id === selectedProduct);

  return (
    <section>
      <h2>Receitas dos produtos</h2>

      <div>
        <label htmlFor="recipe-product">Produto</label>
        <select
          id="recipe-product"
          value={selectedProduct}
          onChange={(event) => handleSelectProduct(event.target.value)}
        >
          <option value="">Selecione um produto</option>
          {products
            .filter((item) => item.is_active)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </select>
      </div>

      {product && (
        <>
          <h3>Composição: {product.name}</h3>

          {rows.map((row, index) => (
            <div key={index}>
              <label htmlFor={`recipe-ingredient-${index}`}>
                Insumo
              </label>
              <select
                id={`recipe-ingredient-${index}`}
                value={row.ingredientId}
                onChange={(event) =>
                  updateRow(index, 'ingredientId', event.target.value)
                }
              >
                <option value="">Selecione um insumo</option>
                {ingredients.map((ingredient) => (
                  <option key={ingredient.id} value={ingredient.id}>
                    {ingredient.name} ({ingredient.unit_code})
                  </option>
                ))}
              </select>

              <label htmlFor={`recipe-quantity-${index}`}>
                Quantidade por unidade do produto
              </label>
              <input
                id={`recipe-quantity-${index}`}
                type="number"
                min="0.001"
                step="0.001"
                value={row.quantity}
                onChange={(event) =>
                  updateRow(index, 'quantity', event.target.value)
                }
              />

              <button type="button" onClick={() => removeRow(index)}>
                Remover
              </button>
            </div>
          ))}

          <button type="button" onClick={addIngredient}>
            Adicionar insumo
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Salvando...' : 'Salvar receita'}
          </button>
        </>
      )}

      {error && <p>{error}</p>}
      {message && <p>{message}</p>}
    </section>
  );
}

export default RecipesManager;
