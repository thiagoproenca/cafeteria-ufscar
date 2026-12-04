import { pool } from '../../config/database.js';

import type { PoolClient } from 'pg';

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
  observations?: string | null;
}

export interface CreateOrderInput {
  origin: 'totem' | 'counter';
  serviceType: 'counter' | 'table';
  tableId?: string | null;
  createdBy: string | null;
  items: CreateOrderItemInput[];
}

export async function insertOrder(input: CreateOrderInput) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Obtém a data local da cafeteria.
    const dateResult = await client.query(
      `SELECT (NOW() AT TIME ZONE 'America/Sao_Paulo')::date AS order_date`,
    );

    const orderDate = dateResult.rows[0].order_date;

    // Serializa a geração de números para pedidos do mesmo dia.
    await client.query(
      `SELECT pg_advisory_xact_lock(hashtext($1))`,
      [String(orderDate)],
    );

    const numberResult = await client.query(
      `SELECT COALESCE(MAX(daily_number), 0) + 1 AS next_number
       FROM orders
       WHERE order_date = $1`,
      [orderDate],
    );

    const dailyNumber = numberResult.rows[0].next_number;

    // Valida a mesa, quando aplicável.
    if (input.serviceType === 'table') {
      const tableResult = await client.query(
        `SELECT id
         FROM tables
         WHERE id = $1 AND is_active = TRUE
         FOR SHARE`,
        [input.tableId],
      );

      if (tableResult.rowCount === 0) {
        throw new Error('TABLE_NOT_FOUND_OR_INACTIVE');
      }
    }

    // Cria o pedido.
    const orderResult = await client.query(
      `INSERT INTO orders (
        daily_number,
        order_date,
        origin,
        service_type,
        table_id,
        created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        dailyNumber,
        orderDate,
        input.origin,
        input.serviceType,
        input.serviceType === 'table' ? input.tableId : null,
        input.createdBy,
      ],
    );

    const order = orderResult.rows[0];

    await client.query(
      `INSERT INTO order_status_history (
        order_id,
        previous_status,
        new_status,
        changed_by
      )
      VALUES ($1, NULL, 'open', $2)`,
      [order.id, input.createdBy],
    );

    const createdItems = [];

    // Cria cada item e registra uma fotografia de sua receita.
    for (const item of input.items) {
      const productResult = await client.query(
        `SELECT id, name, price
         FROM products
         WHERE id = $1 AND is_active = TRUE
         FOR SHARE`,
        [item.productId],
      );

      if (productResult.rowCount === 0) {
        throw new Error('PRODUCT_NOT_FOUND_OR_INACTIVE');
      }

      const product = productResult.rows[0];

      const recipeResult = await client.query(
        `SELECT
           i.id AS ingredient_id,
           i.name AS ingredient_name,
           i.unit_code,
           i.is_active,
           pi.quantity
         FROM product_ingredients pi
         JOIN ingredients i ON i.id = pi.ingredient_id
         WHERE pi.product_id = $1
         ORDER BY i.name
         FOR SHARE OF i`,
        [product.id],
      );

      if (recipeResult.rowCount === 0) {
        throw new Error('PRODUCT_WITHOUT_RECIPE');
      }

      if (recipeResult.rows.some((ingredient) => !ingredient.is_active)) {
        throw new Error('PRODUCT_WITH_INACTIVE_INGREDIENT');
      }

      const itemResult = await client.query(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          quantity,
          unit_price,
          observations
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *`,
        [
          order.id,
          product.id,
          product.name,
          item.quantity,
          product.price,
          item.observations?.trim() || null,
        ],
      );

      const createdItem = itemResult.rows[0];

      for (const ingredient of recipeResult.rows) {
        await client.query(
          `INSERT INTO order_item_ingredients (
            order_item_id,
            ingredient_id,
            ingredient_name,
            unit_code,
            quantity_per_unit
          )
          VALUES ($1, $2, $3, $4, $5)`,
          [
            createdItem.id,
            ingredient.ingredient_id,
            ingredient.ingredient_name,
            ingredient.unit_code,
            ingredient.quantity,
          ],
        );
      }

      createdItems.push(createdItem);
    }

    await client.query('COMMIT');

    return {
      order,
      items: createdItems,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function findOrders(status?: string) {
  const result = await pool.query(
    `SELECT
       o.*,
       COALESCE(
         SUM(
           CASE WHEN oi.is_cancelled = FALSE
           THEN oi.quantity * oi.unit_price
           ELSE 0 END
         ), 0
       ) AS total
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE ($1::varchar IS NULL OR o.status = $1)
     GROUP BY o.id
     ORDER BY o.created_at DESC`,
    [status ?? null],
  );

  return result.rows;
}

export async function findOrderById(id: string) {
  const orderResult = await pool.query(
    `SELECT
       o.*,
       COALESCE(
         SUM(
           CASE WHEN oi.is_cancelled = FALSE
           THEN oi.quantity * oi.unit_price
           ELSE 0 END
         ), 0
       ) AS total
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.id = $1
     GROUP BY o.id`,
    [id],
  );

  if (orderResult.rowCount === 0) {
    return null;
  }

  const itemsResult = await pool.query(
    `SELECT
       oi.*,
       COALESCE(
         json_agg(
           json_build_object(
             'ingredientId', oii.ingredient_id,
             'ingredientName', oii.ingredient_name,
             'unitCode', oii.unit_code,
             'quantityPerUnit', oii.quantity_per_unit
           )
         ) FILTER (WHERE oii.id IS NOT NULL),
         '[]'
       ) AS ingredients
     FROM order_items oi
     LEFT JOIN order_item_ingredients oii
       ON oii.order_item_id = oi.id
     WHERE oi.order_id = $1
     GROUP BY oi.id
     ORDER BY oi.created_at`,
    [id],
  );

  return {
    ...orderResult.rows[0],
    items: itemsResult.rows,
  };
}

export async function findTables() {
  const result = await pool.query(
    `SELECT *
     FROM tables
     ORDER BY number`,
  );

  return result.rows;
}

export async function insertTable(number: number) {
  const result = await pool.query(
    `INSERT INTO tables (number)
     VALUES ($1)
     RETURNING *`,
    [number],
  );

  return result.rows[0];
}

export async function deactivateTable(id: string) {
  const result = await pool.query(
    `UPDATE tables
     SET is_active = FALSE
     WHERE id = $1 AND is_active = TRUE
     RETURNING *`,
    [id],
  );

  return result.rows[0] ?? null;
}

export interface AddOrderItemInput {
  orderId: string;
  productId: string;
  quantity: number;
  observations?: string | null;
}

export async function insertOrderItem(input: AddOrderItemInput) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const orderResult = await client.query(
      `SELECT id, status
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [input.orderId],
    );

    if (orderResult.rowCount === 0) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (orderResult.rows[0].status !== 'open') {
      throw new Error('ORDER_NOT_OPEN');
    }

    const productResult = await client.query(
      `SELECT id, name, price
       FROM products
       WHERE id = $1 AND is_active = TRUE
       FOR SHARE`,
      [input.productId],
    );

    if (productResult.rowCount === 0) {
      throw new Error('PRODUCT_NOT_FOUND_OR_INACTIVE');
    }

    const product = productResult.rows[0];

    const recipeResult = await client.query(
      `SELECT
         i.id AS ingredient_id,
         i.name AS ingredient_name,
         i.unit_code,
         i.is_active,
         pi.quantity
       FROM product_ingredients pi
       JOIN ingredients i ON i.id = pi.ingredient_id
       WHERE pi.product_id = $1
       ORDER BY i.name
       FOR SHARE OF i`,
      [product.id],
    );

    if (recipeResult.rowCount === 0) {
      throw new Error('PRODUCT_WITHOUT_RECIPE');
    }

    if (recipeResult.rows.some((ingredient) => !ingredient.is_active)) {
      throw new Error('PRODUCT_WITH_INACTIVE_INGREDIENT');
    }

    const itemResult = await client.query(
      `INSERT INTO order_items (
        order_id,
        product_id,
        product_name,
        quantity,
        unit_price,
        observations
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        input.orderId,
        product.id,
        product.name,
        input.quantity,
        product.price,
        input.observations?.trim() || null,
      ],
    );

    const item = itemResult.rows[0];

    for (const ingredient of recipeResult.rows) {
      await client.query(
        `INSERT INTO order_item_ingredients (
          order_item_id,
          ingredient_id,
          ingredient_name,
          unit_code,
          quantity_per_unit
        )
        VALUES ($1, $2, $3, $4, $5)`,
        [
          item.id,
          ingredient.ingredient_id,
          ingredient.ingredient_name,
          ingredient.unit_code,
          ingredient.quantity,
        ],
      );
    }

    await client.query('COMMIT');

    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export interface UpdateOrderItemInput {
  itemId: string;
  quantity: number;
  observations?: string | null;
}

export async function updateOrderItem(input: UpdateOrderItemInput) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Localiza e bloqueia o item e seu pedido.
    const itemResult = await client.query(
      `SELECT
         oi.id,
         oi.is_cancelled,
         o.id AS order_id,
         o.status
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.id = $1
       FOR UPDATE OF oi, o`,
      [input.itemId],
    );

    if (itemResult.rowCount === 0) {
      throw new Error('ORDER_ITEM_NOT_FOUND');
    }

    const item = itemResult.rows[0];

    if (item.is_cancelled) {
      throw new Error('ORDER_ITEM_ALREADY_CANCELLED');
    }

    if (item.status !== 'open') {
      throw new Error('ORDER_NOT_OPEN');
    }

    const updateResult = await client.query(
      `UPDATE order_items
      SET
        quantity = $1,
        observations = CASE
          WHEN $2::text IS NULL THEN observations
          ELSE NULLIF($2, '')
        END
      WHERE id = $3
      RETURNING *`,
      [input.quantity, input.observations ?? null, input.itemId],
    );

    await client.query('COMMIT');

    return updateResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export interface CancelOrderItemInput {
  itemId: string;
  reason: string;
  cancelledBy: string;
  authorizedBy?: string;
}

export async function cancelOrderItem(input: CancelOrderItemInput) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const itemResult = await client.query(
      `SELECT
         oi.id,
         oi.order_id,
         oi.is_cancelled,
         o.status
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.id = $1
       FOR UPDATE OF oi, o`,
      [input.itemId],
    );

    if (itemResult.rowCount === 0) {
      throw new Error('ORDER_ITEM_NOT_FOUND');
    }

    const item = itemResult.rows[0];

    if (item.is_cancelled) {
      throw new Error('ORDER_ITEM_ALREADY_CANCELLED');
    }

    if (!['open', 'in_preparation'].includes(item.status)) {
      throw new Error('ORDER_CANNOT_CANCEL_ITEM');
    }

    if (item.status === 'in_preparation' && !input.authorizedBy) {
      throw new Error('ADMIN_AUTHORIZATION_REQUIRED');
    }

    // Durante a preparação, registra a perda integral dos ingredientes.
    if (item.status === 'in_preparation') {
      const ingredientsResult = await client.query(
        `SELECT
           oii.ingredient_id,
           oii.quantity_per_unit,
           oi.quantity
         FROM order_item_ingredients oii
         JOIN order_items oi ON oi.id = oii.order_item_id
         WHERE oi.id = $1
         ORDER BY oii.ingredient_id
         FOR UPDATE OF oi`,
        [input.itemId],
      );

      for (const ingredient of ingredientsResult.rows) {
        const lossQuantity =
          Number(ingredient.quantity_per_unit) *
          Number(ingredient.quantity);

        const updateResult = await client.query(
          `UPDATE ingredients
           SET current_quantity = current_quantity - $1::numeric,
               updated_at = NOW()
           WHERE id = $2
             AND current_quantity >= $1::numeric
           RETURNING id`,
          [lossQuantity, ingredient.ingredient_id],
        );

        if (updateResult.rowCount === 0) {
          throw new Error('INSUFFICIENT_STOCK_FOR_LOSS');
        }

        await client.query(
          `INSERT INTO stock_movements (
            ingredient_id,
            quantity_delta,
            movement_type,
            reason,
            reference_type,
            reference_id
          )
          VALUES ($1, $2, 'loss', $3, 'order_item', $4)`,
          [
            ingredient.ingredient_id,
            -lossQuantity,
            input.reason,
            input.itemId,
          ],
        );
      }
    }

    const updateResult = await client.query(
        `UPDATE order_items
        SET is_cancelled = TRUE,
            cancellation_reason = $1,
            cancelled_by = $2,
            authorized_by = CASE
            WHEN $5 = 'in_preparation' THEN $3::uuid
            ELSE NULL::uuid
            END,
            cancelled_at = NOW()
        WHERE id = $4
        RETURNING *`,
      [
        input.reason,
        input.cancelledBy,
        input.authorizedBy ?? null,
        input.itemId,
        item.status,
      ],
    );

    await client.query('COMMIT');

    return updateResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export type OrderStatus =
  | 'open'
  | 'in_preparation'
  | 'ready'
  | 'completed';

export async function completeOrderInTransaction(
  client: PoolClient,
  orderId: string,
  createdBy: string,
) {
  const ingredientsResult = await client.query(
    `SELECT
       oii.ingredient_id,
       SUM(oi.quantity * oii.quantity_per_unit) AS total_quantity
     FROM order_items oi
     JOIN order_item_ingredients oii
       ON oii.order_item_id = oi.id
     WHERE oi.order_id = $1
       AND oi.is_cancelled = FALSE
     GROUP BY oii.ingredient_id
     ORDER BY oii.ingredient_id`,
    [orderId],
  );

  if (ingredientsResult.rowCount === 0) {
    throw new Error('ORDER_WITHOUT_ACTIVE_ITEMS');
  }

  for (const ingredient of ingredientsResult.rows) {
    const updateResult = await client.query(
      `UPDATE ingredients
       SET current_quantity = current_quantity - $1::numeric,
           updated_at = NOW()
       WHERE id = $2
         AND current_quantity >= $1::numeric
       RETURNING id`,
      [ingredient.total_quantity, ingredient.ingredient_id],
    );

    if (updateResult.rowCount === 0) {
      throw new Error('INSUFFICIENT_STOCK');
    }

    await client.query(
      `INSERT INTO stock_movements (
        ingredient_id,
        quantity_delta,
        movement_type,
        reason,
        reference_type,
        reference_id,
        created_by
      )
      VALUES ($1, -$2::numeric, 'consumption', $3, 'order', $4, $5)`,
      [
        ingredient.ingredient_id,
        ingredient.total_quantity,
        'Consumo referente à conclusão do pedido.',
        orderId,
        createdBy,
      ],
    );
  }

  const updatedResult = await client.query(
    `UPDATE orders
     SET status = 'completed',
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [orderId],
  );

  return updatedResult.rows[0];
}

export async function transitionOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  createdBy: string,
) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const orderResult = await client.query(
      `SELECT id, status
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [orderId],
    );

    if (orderResult.rowCount === 0) {
      throw new Error('ORDER_NOT_FOUND');
    }

    const currentStatus = orderResult.rows[0].status;

    const allowedTransitions: Record<string, string> = {
      open: 'in_preparation',
      in_preparation: 'ready',
      ready: 'completed',
    };

    if (allowedTransitions[currentStatus] !== newStatus) {
      throw new Error('INVALID_ORDER_TRANSITION');
    }

    if (newStatus === 'completed') {
      const updatedOrder = await completeOrderInTransaction(
        client,
        orderId,
        createdBy,
      );

      await client.query(
        `INSERT INTO order_status_history (
          order_id,
          previous_status,
          new_status,
          changed_by
        )
        VALUES ($1, $2, $3, $4)`,
        [orderId, currentStatus, newStatus, createdBy],
      );

      await client.query('COMMIT');
      return updatedOrder;
    }

    const updatedResult = await client.query(
      `UPDATE orders
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [newStatus, orderId],
    );

    await client.query(
      `INSERT INTO order_status_history (
        order_id,
        previous_status,
        new_status,
        changed_by
      )
      VALUES ($1, $2, $3, $4)`,
      [orderId, currentStatus, newStatus, createdBy],
    );

    await client.query('COMMIT');

    return updatedResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export interface CancelOrderInput {
  orderId: string;
  reason: string;
  cancelledBy: string;
  authorizedBy?: string;
}

export async function cancelOrder(input: CancelOrderInput) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Bloqueia o pedido durante todo o cancelamento.
    const orderResult = await client.query(
      `SELECT id, status
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [input.orderId],
    );

    if (orderResult.rowCount === 0) {
      throw new Error('ORDER_NOT_FOUND');
    }

    const order = orderResult.rows[0];

    if (!['open', 'in_preparation'].includes(order.status)) {
      throw new Error('ORDER_CANNOT_BE_CANCELLED');
    }

    if (
      order.status === 'in_preparation' &&
      !input.authorizedBy
    ) {
      throw new Error('ADMIN_AUTHORIZATION_REQUIRED');
    }

    // Busca todos os itens ainda ativos.
    const itemsResult = await client.query(
      `SELECT id, quantity
       FROM order_items
       WHERE order_id = $1
         AND is_cancelled = FALSE
       ORDER BY id
       FOR UPDATE`,
      [input.orderId],
    );

    if (itemsResult.rowCount === 0) {
      throw new Error('ORDER_WITHOUT_ACTIVE_ITEMS');
    }

    // Durante a preparação, registra a perda dos ingredientes.
    if (order.status === 'in_preparation') {
      for (const item of itemsResult.rows) {
        const ingredientsResult = await client.query(
          `SELECT
             ingredient_id,
             quantity_per_unit
           FROM order_item_ingredients
           WHERE order_item_id = $1
           ORDER BY ingredient_id`,
          [item.id],
        );

        for (const ingredient of ingredientsResult.rows) {
          const lossQuantity =
            Number(ingredient.quantity_per_unit) *
            Number(item.quantity);

          const updateResult = await client.query(
            `UPDATE ingredients
             SET current_quantity = current_quantity - $1::numeric,
                 updated_at = NOW()
             WHERE id = $2
               AND current_quantity >= $1::numeric
             RETURNING id`,
            [lossQuantity, ingredient.ingredient_id],
          );

          if (updateResult.rowCount === 0) {
            throw new Error('INSUFFICIENT_STOCK_FOR_LOSS');
          }

          await client.query(
            `INSERT INTO stock_movements (
              ingredient_id,
              quantity_delta,
              movement_type,
              reason,
              reference_type,
              reference_id
            )
            VALUES ($1, $2, 'loss', $3, 'order_item', $4)`,
            [
              ingredient.ingredient_id,
              -lossQuantity,
              input.reason,
              item.id,
            ],
          );
        }
      }
    }

    // Cancela todos os itens ativos.
    await client.query(
      `UPDATE order_items
       SET is_cancelled = TRUE,
           cancellation_reason = $1,
           cancelled_by = $2,
           authorized_by = CASE
             WHEN $5 = 'in_preparation' THEN $3::uuid
             ELSE NULL::uuid
           END,
           cancelled_at = NOW()
       WHERE order_id = $4
         AND is_cancelled = FALSE`,
      [
        input.reason,
        input.cancelledBy,
        input.authorizedBy ?? null,
        input.orderId,
        order.status,
      ],
    );

    // Atualiza o status do pedido.
    const updatedResult = await client.query(
      `UPDATE orders
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [input.orderId],
    );

    await client.query(
      `INSERT INTO order_status_history (
        order_id,
        previous_status,
        new_status,
        changed_by
      )
      VALUES ($1, $2, 'cancelled', $3)`,
      [input.orderId, order.status, input.cancelledBy],
    );

    await client.query('COMMIT');

    return updatedResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
