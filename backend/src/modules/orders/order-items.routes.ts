import { Router } from 'express';

import {
  cancelOrderItemController,
  postOrderItemController,
} from './order-items.controller.js';

import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticateToken);

// Adicionar item a um pedido
router.post(
  '/:orderId/items',
  authorizeRoles('admin', 'attendant'),
  postOrderItemController,
);

// Cancelar uma linha integralmente
router.patch(
  '/items/:id/cancel',
  authorizeRoles('admin', 'attendant'),
  cancelOrderItemController,
);

export { router as orderItemsRoutes };
