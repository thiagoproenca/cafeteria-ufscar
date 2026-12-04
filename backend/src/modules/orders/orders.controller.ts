import type { Request, Response } from 'express';

import {
  addItemToOrder,
  cancelOrderById,
  createOrder,
  createTable,
  deactivateTableById,
  getOrder,
  getOrders,
  getTables,
  updateOrderStatus,
  updateOrderItemQuantity,
} from './orders.service.js';

import { InventoryError } from '../inventory/inventory.service.js';

function handleError(error: unknown, res: Response) {
  if (error instanceof InventoryError) {
    return res.status(error.statusCode).json({
      error: error.message,
    });
  }

  console.error(error);

  return res.status(500).json({
    error: 'Erro interno do servidor.',
  });
}

export async function postOrderController(req: Request, res: Response) {
  try {
    const order = await createOrder({
      ...req.body,
      createdBy: req.user!.userId,
    });

    return res.status(201).json(order);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getOrdersController(req: Request, res: Response) {
  try {
    const status =
      typeof req.query.status === 'string'
        ? req.query.status
        : undefined;

    const orders = await getOrders(status);

    return res.status(200).json(orders);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getOrderController(req: Request, res: Response) {
  try {
    const order = await getOrder(req.params.id as string);

    return res.status(200).json(order);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getTablesController(req: Request, res: Response) {
  try {
    const tables = await getTables();

    return res.status(200).json(tables);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function postTableController(req: Request, res: Response) {
  try {
    const table = await createTable(req.body.number);

    return res.status(201).json(table);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deactivateTableController(
  req: Request,
  res: Response,
) {
  try {
    const table = await deactivateTableById(req.params.id as string);

    return res.status(200).json(table);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function updateOrderStatusController(
  req: Request,
  res: Response,
) {
  try {
    const order = await updateOrderStatus({
      orderId: req.params.id as string,
      userId: req.user!.userId,
      newStatus: req.body.status,
      role: req.user!.role,
    });

    return res.status(200).json(order);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function cancelOrderController(
  req: Request,
  res: Response,
) {
  try {
    const order = await cancelOrderById({
      orderId: req.params.id as string,
      reason: req.body.reason,
      userId: req.user!.userId,
      role: req.user!.role,
    });

    return res.status(200).json(order);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function postTotemOrderController(
  req: Request,
  res: Response,
) {
  try {
    const order = await createOrder({
      origin: 'totem',
      serviceType: req.body.serviceType,
      tableId: req.body.tableId,
      createdBy: null,
      items: req.body.items,
    });

    return res.status(201).json(order);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function postOrderItemController(
  req: Request,
  res: Response,
) {
  try {
    const item = await addItemToOrder({
      orderId: req.params.id as string,
      productId: req.body.productId,
      quantity: req.body.quantity,
      observations: req.body.observations,
    });

    return res.status(201).json(item);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function putOrderItemController(
  req: Request,
  res: Response,
) {
  try {
    const item = await updateOrderItemQuantity({
      itemId: req.params.itemId as string,
      quantity: req.body.quantity,
      observations: req.body.observations,
    });

    return res.status(200).json(item);
  } catch (error) {
    return handleError(error, res);
  }
}