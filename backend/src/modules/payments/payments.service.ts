import {
  findPaymentsByOrder,
  processPaymentTransaction,
} from './payments.repository.js';

import {
  MockPaymentGateway,
  type PaymentMethod,
} from './payment.gateway.js';

import { InventoryError } from '../inventory/inventory.service.js';

const paymentGateway = new MockPaymentGateway();

export async function createPayment(input: {
  orderId: string;
  paymentMethod: PaymentMethod;
  amount: number;
  amountReceived?: number;
  userId: string;
  cardLast4?: string;
}) {
  if (!input.orderId || !input.userId) {
    throw new InventoryError(
      'Pedido ou usuário não identificado.',
      400,
    );
  }

  if (!['cash', 'pix', 'card'].includes(input.paymentMethod)) {
    throw new InventoryError(
      'Forma de pagamento inválida.',
      400,
    );
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new InventoryError(
      'O valor do pagamento deve ser maior que zero.',
      400,
    );
  }

  if (
    input.paymentMethod === 'cash' &&
    (
      input.amountReceived === undefined ||
      !Number.isFinite(input.amountReceived) ||
      input.amountReceived < input.amount
    )
  ) {
    throw new InventoryError(
      'O valor recebido em dinheiro deve ser igual ou superior ao pagamento.',
      400,
    );
  }

  if (
    input.paymentMethod !== 'cash' &&
    input.amountReceived !== undefined
  ) {
    throw new InventoryError(
      'O valor recebido só deve ser informado para pagamentos em dinheiro.',
      400,
    );
  }

  if (
    input.paymentMethod === 'card' &&
    (!input.cardLast4 || !/^\d{4}$/.test(input.cardLast4))
  ) {
    throw new InventoryError(
      'Informe os quatro últimos dígitos do cartão.',
      400,
    );
  }

  if (
    input.paymentMethod !== 'card' &&
    input.cardLast4 !== undefined
  ) {
    throw new InventoryError(
      'Os dados do cartão só devem ser informados para pagamentos com cartão.',
      400,
    );
  }

  try {
    return await processPaymentTransaction({
      orderId: input.orderId,
      paymentMethod: input.paymentMethod,
      amount: input.amount,
      amountReceived: input.amountReceived,
      createdBy: input.userId,

      processGateway: async (paymentId) => {
        return paymentGateway.processPayment({
          paymentId,
          orderId: input.orderId,
          method: input.paymentMethod,
          amount: input.amount,
          cardLast4: input.cardLast4,
        });
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { message: string; status: number }> = {
        ORDER_NOT_FOUND: {
          message: 'Pedido não encontrado.',
          status: 404,
        },
        ORDER_NOT_READY: {
          message: 'Só é possível registrar pagamentos de pedidos prontos.',
          status: 409,
        },
        PAYMENT_EXCEEDS_REMAINING: {
          message: 'O pagamento excede o valor restante do pedido.',
          status: 409,
        },
        ORDER_WITHOUT_ACTIVE_ITEMS: {
          message: 'O pedido não possui itens válidos para conclusão.',
          status: 400,
        },
        INSUFFICIENT_STOCK: {
          message: 'Estoque insuficiente para concluir o pedido.',
          status: 409,
        },
      };

      const result = messages[error.message];

      if (result) {
        throw new InventoryError(result.message, result.status);
      }
    }

    throw error;
  }
}

export async function getOrderPayments(orderId: string) {
  if (!orderId) {
    throw new InventoryError(
      'Identificador do pedido não informado.',
      400,
    );
  }

  return findPaymentsByOrder(orderId);
}