import { pool } from '../../config/database.js';

export interface RecipeIngredientInput {
  ingredientId: string;
  quantity: number;
}

export async function listProductRecipe(productId: string) {
  const result = await pool.query(
    `SELECT
       pi.product_id,
       pi.ingredient_id,
       i.name AS ingredient_name,
       i.unit_code,
       u.name AS unit_name,
       pi.quantity,
       i.is_active AS ingredient_is_active
     FROM product_ingredients pi
     JOIN ingredients i ON i.id = pi.ingredient_id
     JOIN measurement_units u ON u.code = i.unit_code
     WHERE pi.product_id = $1
     ORDER BY i.name`,
    [productId],
  );

  return result.rows;
}

export async function replaceProductRecipe(
  productId: string,
  ingredients: RecipeIngredientInput[],
) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Bloqueia o produto durante a alteração da receita.
    const productResult = await client.query(
      `SELECT id, is_active
       FROM products
       WHERE id = $1
       FOR UPDATE`,
      [productId],
    );

    if (productResult.rowCount === 0) {
      throw new Error('PRODUCT_NOT_FOUND');
    }

    if (!productResult.rows[0].is_active) {
      throw new Error('PRODUCT_INACTIVE');
    }

    // Verifica e bloqueia os ingredientes utilizados.
    const ingredientIds = ingredients.map(
      (ingredient) => ingredient.ingredientId,
    );

    const ingredientResult = await client.query(
      `SELECT id
       FROM ingredients
       WHERE id = ANY($1::uuid[])
         AND is_active = TRUE
       FOR UPDATE`,
      [ingredientIds],
    );

    if (ingredientResult.rowCount !== ingredientIds.length) {
      throw new Error('INGREDIENT_INACTIVE_OR_NOT_FOUND');
    }

    // Substitui a receita anterior.
    await client.query(
      'DELETE FROM product_ingredients WHERE product_id = $1',
      [productId],
    );

    for (const ingredient of ingredients) {
      await client.query(
        `INSERT INTO product_ingredients (
           product_id,
           ingredient_id,
           quantity
         )
         VALUES ($1, $2, $3)`,
        [productId, ingredient.ingredientId, ingredient.quantity],
      );
    }

    await client.query('COMMIT');

    return await listProductRecipe(productId);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}