import { Router } from 'express';

import {
  getOrderPaymentsController,
  postPaymentController,
} from './payments.controller.js';

import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';
import { permissions } from '../../shared/permissions.js';

const router = Router();

router.use(authenticateToken);

// Consulta de pagamentos de um pedido
router.get(
  '/orders/:orderId',
  authorizeRoles(...permissions.payments.read),
  getOrderPaymentsController,
);

// Registro de pagamento
router.post(
  '/orders/:orderId',
  authorizeRoles(...permissions.payments.manage),
  postPaymentController,
);

export { router as paymentsRoutes };