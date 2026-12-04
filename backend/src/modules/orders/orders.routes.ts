import { Router } from 'express';

import {
  postOrderItemController,
  putOrderItemController,
  cancelOrderController,
  deactivateTableController,
  getOrderController,
  getOrdersController,
  getTablesController,
  postOrderController,
  postTableController,
  updateOrderStatusController,
} from './orders.controller.js';

import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';
import { permissions } from '../../shared/permissions.js';

const router = Router();

// Todas as rotas exigem autenticação.
router.use(authenticateToken);

// Consulta de mesas
router.get(
  '/tables',
  authorizeRoles('admin', 'attendant'),
  getTablesController,
);

// Gerenciamento de mesas
router.post(
  '/tables',
  authorizeRoles('admin'),
  postTableController,
);

router.patch(
  '/tables/:id/deactivate',
  authorizeRoles('admin'),
  deactivateTableController,
);

// Criação e consulta de pedidos
router.post(
  '/',
  authorizeRoles(...permissions.orders.create),
  postOrderController,
);

router.post(
  '/:id/items',
  authorizeRoles(...permissions.orders.create),
  postOrderItemController,
);

router.get(
  '/',
  authorizeRoles(...permissions.orders.read),
  getOrdersController,
);

router.get(
  '/:id',
  authorizeRoles(...permissions.orders.read),
  getOrderController,
);

router.patch(
  '/:id/status',
  authorizeRoles('admin', 'attendant', 'kitchen'),
  updateOrderStatusController,
);

router.patch(
  '/:id/cancel',
  authorizeRoles('admin', 'attendant'),
  cancelOrderController,
);

router.put(
  '/:id/items/:itemId',
  authorizeRoles(...permissions.orders.create),
  putOrderItemController,
);

export { router as ordersRoutes };
