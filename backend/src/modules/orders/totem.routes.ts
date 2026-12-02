import { Router } from 'express';

import { postTotemOrderController } from './orders.controller.js';

const router = Router();

// Criação pública de pedidos pelo Totem.
router.post('/orders', postTotemOrderController);

export { router as totemRoutes };