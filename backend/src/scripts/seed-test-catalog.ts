import 'dotenv/config';
import { pool } from '../config/database.js';

const ingredients = [
  {
    name: 'Café em grãos',
    unitCode: 'g',
    initialQuantity: 1000,
    minimumQuantity: 200,
  },
  {
    name: 'Leite',
    unitCode: 'ml',
    initialQuantity: 5000,
    minimumQuantity: 1000,
  },
  {
    name: 'Chocolate em pó',
    unitCode: 'g',
    initialQuantity: 1000,
    minimumQuantity: 200,
  },
  {
    name: 'Açúcar',
    unitCode: 'g',
    initialQuantity: 1000,
    minimumQuantity: 200,
  },
  {
    name: 'Pão de queijo congelado',
    unitCode: 'un',
    initialQuantity: 100,
    minimumQuantity: 20,
  },
] as const;

const products = [
  {
    name: 'Café expresso',
    description: 'Café expresso tradicional.',
    price: 6.00,
    recipe: [
      { ingredient: 'Café em grãos', quantity: 10 },
    ],
  },
  {
    name: 'Café com leite',
    description: 'Café com leite quente.',
    price: 8.00,
    recipe: [
      { ingredient: 'Café em grãos', quantity: 10 },
      { ingredient: 'Leite', quantity: 150 },
    ],
  },
  {
    name: 'Chocolate quente',
    description: 'Bebida quente de leite com chocolate.',
    price: 9.00,
    recipe: [
      { ingredient: 'Leite', quantity: 180 },
      { ingredient: 'Chocolate em pó', quantity: 20 },
      { ingredient: 'Açúcar', quantity: 10 },
    ],
  },
  {
    name: 'Pão de queijo',
    description: 'Pão de queijo assado.',
    price: 6.00,
    recipe: [
      { ingredient: 'Pão de queijo congelado', quantity: 1 },
    ],
  },
] as const;

async function main() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `SELECT
        (SELECT COUNT(*) FROM ingredients) AS ingredients,
        (SELECT COUNT(*) FROM products) AS products,
        (SELECT COUNT(*) FROM product_ingredients) AS recipes,
        (SELECT COUNT(*) FROM stock_movements) AS movements`,
    );

    const counts = existing.rows[0];

    if (
      Number(counts.ingredients) > 0 ||
      Number(counts.products) > 0 ||
      Number(counts.recipes) > 0 ||
      Number(counts.movements) > 0
    ) {
      throw new Error(
        'Já existem dados de catálogo ou movimentações. Operação cancelada.',
      );
    }

    const ingredientIds = new Map<string, string>();

    for (const ingredient of ingredients) {
      const result = await client.query(
        `INSERT INTO ingredients (
          name,
          unit_code,
          current_quantity,
          minimum_quantity
        )
        VALUES ($1, $2, 0, $3)
        RETURNING id`,
        [
          ingredient.name,
          ingredient.unitCode,
          ingredient.minimumQuantity,
        ],
      );

      const ingredientId = result.rows[0].id;

      ingredientIds.set(ingredient.name, ingredientId);

      await client.query(
        `INSERT INTO stock_movements (
          ingredient_id,
          quantity_delta,
          movement_type,
          reason
        )
        VALUES ($1, $2, 'entry', $3)`,
        [
          ingredientId,
          ingredient.initialQuantity,
          'Carga inicial do catálogo de testes.',
        ],
      );

      await client.query(
        `UPDATE ingredients
         SET current_quantity = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [ingredient.initialQuantity, ingredientId],
      );
    }

    const productIds = new Map<string, string>();

    for (const product of products) {
      const result = await client.query(
        `INSERT INTO products (
          name,
          description,
          price
        )
        VALUES ($1, $2, $3)
        RETURNING id`,
        [product.name, product.description, product.price],
      );

      const productId = result.rows[0].id;

      productIds.set(product.name, productId);

      for (const item of product.recipe) {
        const ingredientId = ingredientIds.get(item.ingredient);

        if (!ingredientId) {
          throw new Error(
            `Ingrediente não encontrado na configuração: ${item.ingredient}`,
          );
        }

        await client.query(
          `INSERT INTO product_ingredients (
            product_id,
            ingredient_id,
            quantity
          )
          VALUES ($1, $2, $3)`,
          [productId, ingredientId, item.quantity],
        );
      }
    }

    await client.query('COMMIT');

    console.log('Catálogo de teste criado com sucesso!');
    console.log(`Ingredientes: ${ingredientIds.size}`);
    console.log(`Produtos: ${productIds.size}`);
    console.log('Receitas cadastradas com sucesso.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error('Erro ao criar catálogo de teste:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
