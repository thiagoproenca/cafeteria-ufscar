import { pool } from '../../config/database.js';

export async function getSalesSummary(
  startDate: string,
  endDate: string,
) {
  const result = await pool.query(
    `WITH filtered_orders AS (
       SELECT id
       FROM orders
       WHERE status = 'completed'
        AND created_at >= (
            $1::date::timestamp AT TIME ZONE 'America/Sao_Paulo'
        )
        AND created_at < (
            $2::date::timestamp AT TIME ZONE 'America/Sao_Paulo'
        )
     ),
     payment_totals AS (
       SELECT
         p.payment_method,
         SUM(p.amount) AS amount
       FROM payments p
       INNER JOIN filtered_orders o ON o.id = p.order_id
       WHERE p.status = 'approved'
       GROUP BY p.payment_method
     )
     SELECT
       (SELECT COUNT(*) FROM filtered_orders) AS order_count,
       COALESCE(
         (SELECT SUM(amount) FROM payment_totals),
         0
       ) AS revenue,
       COALESCE(
         (
           SELECT json_agg(
             json_build_object(
               'payment_method', payment_method,
               'amount', amount,
               'percentage',
                 ROUND(
                   amount * 100.0 /
                   NULLIF((SELECT SUM(amount) FROM payment_totals), 0),
                   2
                 )
             )
             ORDER BY payment_method
           )
           FROM payment_totals
         ),
         '[]'::json
       ) AS payment_methods`,
    [startDate, endDate],
  );

  return result.rows[0];
}
