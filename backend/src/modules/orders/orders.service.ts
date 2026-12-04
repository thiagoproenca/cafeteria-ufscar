import {
  cancelOrder,
  cancelOrderItem,
  deactivateTable,
  findOrderById,
  findOrders,
  findTables,
  insertOrder,
  insertOrderItem,
  insertTable,
  transitionOrderStatus,
  updateOrderItem,
  type CreateOrderInput,
  type OrderStatus,
} from './orders.repository.js';

import { InventoryError } from '../inventory/inventory.service.js';

const validStatuses = [
  'open',
  'in_preparation',
  'ready',
  'completed',
  'cancelled',
];

export async function createOrder(input: CreateOrderInput) {
  if (!['totem', 'counter'].includes(input.origin)) {
    throw new InventoryError('Origem do pedido inválida.', 400);
  }

  if (!['counter', 'table'].includes(input.serviceType)) {
    throw new InventoryError('Tipo de atendimento inválido.', 400);
  }

  if (input.serviceType === 'table' && !input.tableId) {
    throw new InventoryError('Informe a mesa do pedido.', 400);
  }

  if (input.serviceType === 'counter' && input.tableId) {
    throw new InventoryError(
      'Pedidos de balcão não devem possuir mesa associada.',
      400,
    );
  }

  if (input.origin === 'counter' && !input.createdBy) {
    throw new InventoryError('Funcionário responsável não informado.', 400);
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new InventoryError(
      'O pedido deve possuir pelo menos um item.',
      400,
    );
  }

  for (const item of input.items) {
    if (!item.productId) {
      throw new InventoryError('Produto não informado.', 400);
    }

    if (
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      throw new InventoryError(
        'A quantidade dos itens deve ser um número inteiro positivo.',
        400,
      );
    }

    if (
      item.observations !== undefined &&
      item.observations !== null &&
      typeof item.observations !== 'string'
    ) {
      throw new InventoryError(
        'A observação do item deve ser um texto.',
        400,
      );
    }

    if (item.observations && item.observations.length > 500) {
      throw new InventoryError(
        'A observação do item deve ter no máximo 500 caracteres.',
        400,
      );
    }
  }

  try {
    return await insertOrder(input);
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, string> = {
        TABLE_NOT_FOUND_OR_INACTIVE: 'Mesa não encontrada ou inativa.',
        PRODUCT_NOT_FOUND_OR_INACTIVE: 'Produto não encontrado ou inativo.',
        PRODUCT_WITHOUT_RECIPE: 'O produto não possui receita cadastrada.',
        PRODUCT_WITH_INACTIVE_INGREDIENT:
          'A receita contém ingredientes inativos.',
      };

      const message = messages[error.message];

      if (message) {
        throw new InventoryError(message, 400);
      }
    }

    throw error;
  }
}

export async function getOrders(status?: string) {
  if (status && !validStatuses.includes(status)) {
    throw new InventoryError('Status de pedido inválido.', 400);
  }

  return findOrders(status);
}

export async function getOrder(id: string) {
  if (!id) {
    throw new InventoryError('Identificador do pedido não informado.', 400);
  }

  const order = await findOrderById(id);

  if (!order) {
    throw new InventoryError('Pedido não encontrado.', 404);
  }

  return order;
}

export async function getTables() {
  return findTables();
}

export async function createTable(number: number) {
  if (!Number.isInteger(number) || number <= 0) {
    throw new InventoryError(
      'O número da mesa deve ser um inteiro positivo.',
      400,
    );
  }

  try {
    return await insertTable(number);
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new InventoryError('Já existe uma mesa com esse número.', 409);
    }

    throw error;
  }
}

export async function deactivateTableById(id: string) {
  if (!id) {
    throw new InventoryError('Identificador da mesa não informado.', 400);
  }

  const table = await deactivateTable(id);

  if (!table) {
    throw new InventoryError('Mesa não encontrada ou já inativa.', 404);
  }

  return table;
}

export async function addItemToOrder(input: {
  orderId: string;
  productId: string;
  quantity: number;
  observations?: string | null;
}) {
  if (!input.orderId || !input.productId) {
    throw new InventoryError(
      'Pedido e produto devem ser informados.',
      400,
    );
  }

  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new InventoryError(
      'A quantidade deve ser um número inteiro positivo.',
      400,
    );
  }

  if (
    input.observations !== undefined &&
    input.observations !== null &&
    typeof input.observations !== 'string'
  ) {
    throw new InventoryError(
      'A observação do item deve ser um texto.',
      400,
    );
  }

  if (input.observations && input.observations.length > 500) {
    throw new InventoryError(
      'A observação do item deve ter no máximo 500 caracteres.',
      400,
    );
  }

  try {
    return await insertOrderItem(input);
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, string> = {
        ORDER_NOT_FOUND: 'Pedido não encontrado.',
        ORDER_NOT_OPEN: 'Só é possível adicionar itens a pedidos em aberto.',
        PRODUCT_NOT_FOUND_OR_INACTIVE: 'Produto não encontrado ou inativo.',
        PRODUCT_WITHOUT_RECIPE: 'O produto não possui receita cadastrada.',
        PRODUCT_WITH_INACTIVE_INGREDIENT:
          'A receita contém ingredientes inativos.',
      };

      const message = messages[error.message];

      if (message) {
        throw new InventoryError(message, 400);
      }
    }

    throw error;
  }
}

export async function updateOrderItemQuantity(input: {
  itemId: string;
  quantity: number;
  observations?: string | null;
}) {
  if (!input.itemId) {
    throw new InventoryError(
      'Identificador do item não informado.',
      400,
    );
  }

  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new InventoryError(
      'A quantidade deve ser um número inteiro positivo.',
      400,
    );
  }

  if (
    input.observations !== undefined &&
    input.observations !== null &&
    typeof input.observations !== 'string'
  ) {
    throw new InventoryError(
      'A observação do item deve ser um texto.',
      400,
    );
  }

  if (input.observations && input.observations.length > 500) {
    throw new InventoryError(
      'A observação do item deve ter no máximo 500 caracteres.',
      400,
    );
  }

  try {
    return await updateOrderItem(input);
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { message: string; status: number }> = {
        ORDER_ITEM_NOT_FOUND: {
          message: 'Item do pedido não encontrado.',
          status: 404,
        },
        ORDER_ITEM_ALREADY_CANCELLED: {
          message: 'Não é possível alterar um item cancelado.',
          status: 409,
        },
        ORDER_NOT_OPEN: {
          message: 'Só é possível alterar itens de pedidos em aberto.',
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

export async function cancelOrderItemById(input: {
  itemId: string;
  reason: string;
  userId: string;
  role: 'admin' | 'attendant' | 'kitchen';
}) {
  if (!input.itemId) {
    throw new InventoryError('Identificador do item não informado.', 400);
  }

  if (!input.reason || !input.reason.trim()) {
    throw new InventoryError('A justificativa do cancelamento é obrigatória.', 400);
  }

  if (!input.userId) {
    throw new InventoryError('Usuário responsável não identificado.', 401);
  }

  if (!['admin', 'attendant'].includes(input.role)) {
    throw new InventoryError(
      'Você não tem permissão para cancelar itens.',
      403,
    );
  }

  try {
    return await cancelOrderItem({
      itemId: input.itemId,
      reason: input.reason.trim(),
      cancelledBy: input.userId,
      authorizedBy: input.role === 'admin' ? input.userId : undefined,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { message: string; status: number }> = {
        ORDER_ITEM_NOT_FOUND: {
          message: 'Item do pedido não encontrado.',
          status: 404,
        },
        ORDER_ITEM_ALREADY_CANCELLED: {
          message: 'Esse item já foi cancelado.',
          status: 409,
        },
        ORDER_CANNOT_CANCEL_ITEM: {
          message: 'Não é possível cancelar itens neste status do pedido.',
          status: 400,
        },
        ADMIN_AUTHORIZATION_REQUIRED: {
          message: 'O cancelamento durante a preparação exige um administrador.',
          status: 403,
        },
        INSUFFICIENT_STOCK_FOR_LOSS: {
          message: 'Estoque insuficiente para registrar a perda dos ingredientes.',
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

export async function cancelOrderById(input: {
  orderId: string;
  reason: string;
  userId: string;
  role: 'admin' | 'attendant' | 'kitchen';
}) {
  if (!input.orderId) {
    throw new InventoryError(
      'Identificador do pedido não informado.',
      400,
    );
  }

  if (!input.reason || !input.reason.trim()) {
    throw new InventoryError(
      'A justificativa do cancelamento é obrigatória.',
      400,
    );
  }

  if (!input.userId) {
    throw new InventoryError(
      'Usuário responsável não identificado.',
      401,
    );
  }

  if (!['admin', 'attendant'].includes(input.role)) {
    throw new InventoryError(
      'Você não tem permissão para cancelar pedidos.',
      403,
    );
  }

  try {
    return await cancelOrder({
      orderId: input.orderId,
      reason: input.reason.trim(),
      cancelledBy: input.userId,
      authorizedBy: input.role === 'admin' ? input.userId : undefined,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { message: string; status: number }> = {
        ORDER_NOT_FOUND: {
          message: 'Pedido não encontrado.',
          status: 404,
        },
        ORDER_CANNOT_BE_CANCELLED: {
          message: 'Não é possível cancelar um pedido neste status.',
          status: 409,
        },
        ORDER_WITHOUT_ACTIVE_ITEMS: {
          message: 'O pedido não possui itens ativos para cancelar.',
          status: 400,
        },
        ADMIN_AUTHORIZATION_REQUIRED: {
          message: 'O cancelamento durante a preparação exige um administrador.',
          status: 403,
        },
        INSUFFICIENT_STOCK_FOR_LOSS: {
          message: 'Estoque insuficiente para registrar a perda dos ingredientes.',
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

export async function updateOrderStatus(input: {
  orderId: string;
  newStatus: OrderStatus;
  role: 'admin' | 'attendant' | 'kitchen';
  userId: string;
}) {
  if (!input.orderId) {
    throw new InventoryError(
      'Identificador do pedido não informado.',
      400,
    );
  }

  if (input.newStatus === 'completed') {
    throw new InventoryError(
      'A conclusão do pedido depende da confirmação do pagamento integral.',
      409,
    );
  }

  const allowedRoles: Record<OrderStatus, string[]> = {
    open: [],
    in_preparation: ['admin', 'kitchen'],
    ready: ['admin', 'kitchen'],
    completed: ['admin', 'attendant'],
  };

  if (!allowedRoles[input.newStatus]) {
    throw new InventoryError('Status de destino inválido.', 400);
  }

  if (!allowedRoles[input.newStatus].includes(input.role)) {
    throw new InventoryError(
      'Você não tem permissão para executar essa transição.',
      403,
    );
  }

  try {
    return await transitionOrderStatus(
      input.orderId,
      input.newStatus,
      input.userId,
    );
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { message: string; status: number }> = {
        ORDER_NOT_FOUND: {
          message: 'Pedido não encontrado.',
          status: 404,
        },
        INVALID_ORDER_TRANSITION: {
          message: 'Transição de status não permitida.',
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
