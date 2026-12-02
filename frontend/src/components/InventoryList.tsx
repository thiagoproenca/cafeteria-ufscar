
import { useEffect, useState } from 'react';
import { getIngredients, type Ingredient } from '../services/inventory';

function InventoryList() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getIngredients()
      .then(setIngredients)
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : 'Erro ao carregar estoque.',
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Carregando estoque...</p>;
  if (error) return <p>{error}</p>;

  return (
    <section>
      <h2>Estoque</h2>

      {ingredients.length === 0 ? (
        <p>Nenhum ingrediente cadastrado.</p>
      ) : (
        <ul>
          {ingredients.map((ingredient) => {
            const belowMinimum =
              Number(ingredient.current_quantity) <
              Number(ingredient.minimum_quantity);

            return (
              <li key={ingredient.id}>
                <strong>{ingredient.name}</strong>
                {' — '}
                Atual: {Number(ingredient.current_quantity)} {ingredient.unit_code}
                {' | Mínimo: '}
                {Number(ingredient.minimum_quantity)} {ingredient.unit_code}

                {belowMinimum && <strong> — Estoque baixo</strong>}
                {!ingredient.is_active && <span> (Inativo)</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default InventoryList;
