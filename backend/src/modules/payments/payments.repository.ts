import { pool } from '../../config/database.js';
import { completeOrderInTransaction } from '../orders/orders.repository.js';

export interface CreatePaymentInput {
  orderId: string;
  paymentMethod: 'cash' | 'pix' | 'card';
  amount: number;
  amountReceived?: number;
  createdBy: string;
}

export async function insertPayment(input: CreatePaymentInput) {
  const result = await pool.query(
    `INSERT INTO payments (
      order_id,
      payment_method,
      amount,
      amount_received,
      created_by
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *`,
    [
      input.orderId,
      input.paymentMethod,
      input.amount,
      input.amountReceived ?? null,
      input.createdBy,
    ],
  );

  return result.rows[0];
}

export async function updatePaymentStatus(
  paymentId: string,
  status: 'approved' | 'failed',
  gatewayReference: string,
) {
  const result = await pool.query(
    `UPDATE payments
     SET status = $1,
         gateway_reference = $2
     WHERE id = $3
       AND status = 'pending'
     RETURNING *`,
    [status, gatewayReference, paymentId],
  );

  return result.rows[0] ?? null;
}

export async function findPaymentsByOrder(orderId: string) {
  const result = await pool.query(
    `SELECT *
     FROM payments
     WHERE order_id = $1
     ORDER BY created_at`,
    [orderId],
  );

  return result.rows;
}

export interface ProcessPaymentInput extends CreatePaymentInput {
  processGateway: (
    paymentId: string,
  ) => Promise<{
    approved: boolean;
    reference: string;
  }>;
}

export async function processPaymentTransaction(
  input: ProcessPaymentInput,
) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Bloqueia o pedido para serializar os pagamentos.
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

    if (orderResult.rows[0].status !== 'ready') {
      throw new Error('ORDER_NOT_READY');
    }

    // Calcula o valor atual do pedido.
    const totalResult = await client.query(
      `SELECT COALESCE(
         SUM(
           CASE WHEN is_cancelled = FALSE
           THEN quantity * unit_price
           ELSE 0 END
         ), 0
       ) AS total
       FROM order_items
       WHERE order_id = $1`,
      [input.orderId],
    );

    const orderTotal = Number(totalResult.rows[0].total);

    // Consulta o valor já aprovado.
    const paidResult = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM payments
       WHERE order_id = $1
         AND status = 'approved'`,
      [input.orderId],
    );

    const approvedTotal = Number(paidResult.rows[0].total);

    const remaining = Math.round(
      (orderTotal - approvedTotal) * 100,
    ) / 100;

    if (input.amount > remaining) {
      throw new Error('PAYMENT_EXCEEDS_REMAINING');
    }

    // Registra o pagamento como pendente.
    const paymentResult = await client.query(
      `INSERT INTO payments (
        order_id,
        payment_method,
        amount,
        amount_received,
        created_by
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        input.orderId,
        input.paymentMethod,
        input.amount,
        input.amountReceived ?? null,
        input.createdBy,
      ],
    );

    const payment = paymentResult.rows[0];

    // Processa pelo gateway (MockPaymentGateway neste projeto).
    const gatewayResult = await input.processGateway(payment.id);

    const status = gatewayResult.approved ? 'approved' : 'failed';

    const updatedPaymentResult = await client.query(
      `UPDATE payments
       SET status = $1,
           gateway_reference = $2
       WHERE id = $3
       RETURNING *`,
      [status, gatewayResult.reference, payment.id],
    );

    const updatedPayment = updatedPaymentResult.rows[0];

    const newApprovedTotal = gatewayResult.approved
      ? approvedTotal + Number(input.amount)
      : approvedTotal;

    let completedOrder = null;

    // Conclui o pedido e baixa o estoque na mesma transação.
    if (newApprovedTotal >= orderTotal) {
      completedOrder = await completeOrderInTransaction(
        client,
        input.orderId,
        input.createdBy,
      );
    }

    await client.query('COMMIT');

    return {
      payment: updatedPayment,
      orderStatus: completedOrder ? 'completed' : 'ready',
      orderTotal,
      approvedTotal: newApprovedTotal,
      remaining: Math.max(0, orderTotal - newApprovedTotal),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}