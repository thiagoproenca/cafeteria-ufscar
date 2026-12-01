import { Router } from 'express';
import { postStockMovement } from './inventory.controller.js';

const router = Router();

router.post('/movements', postStockMovement);

export { router as inventoryRoutes };
