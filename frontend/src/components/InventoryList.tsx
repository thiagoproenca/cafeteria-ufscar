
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

  const activeIngredients = ingredients.filter(
    (ingredient) => ingredient.is_active,
  );

  const lowStockIngredients = activeIngredients.filter(
    (ingredient) =>
      Number(ingredient.current_quantity) <=
      Number(ingredient.minimum_quantity),
  );

  return (
    <section>
      <h2>Estoque</h2>

      {lowStockIngredients.length > 0 && (
        <div
          role="alert"
          style={{
            padding: '12px',
            marginBottom: '12px',
            backgroundColor: '#fff3cd',
            border: '1px solid #e0b84c',
            borderRadius: '6px',
            color: '#664d03',
          }}
        >
          <strong>
            Atenção: {lowStockIngredients.length}{' '}
            {lowStockIngredients.length === 1
              ? 'ingrediente está'
              : 'ingredientes estão'}{' '}
            com estoque baixo ou no limite mínimo.
          </strong>
        </div>
      )}

      {ingredients.length === 0 ? (
        <p>Nenhum ingrediente cadastrado.</p>
      ) : (
        <ul>
          {ingredients.map((ingredient) => {
            const lowStock =
              ingredient.is_active &&
              Number(ingredient.current_quantity) <=
                Number(ingredient.minimum_quantity);

            return (
              <li key={ingredient.id}>
                <strong>{ingredient.name}</strong>
                {' — '}
                Atual: {Number(ingredient.current_quantity)}{' '}
                {ingredient.unit_code}
                {' | Mínimo: '}
                {Number(ingredient.minimum_quantity)} {ingredient.unit_code}

                {lowStock && (
                  <strong
                    style={{
                      color: '#b42318',
                      marginLeft: '8px',
                    }}
                  >
                    ⚠ Estoque baixo
                  </strong>
                )}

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
