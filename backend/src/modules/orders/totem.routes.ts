import { Router } from 'express';
import { pool } from '../../config/database.js';
import {
  getTablesController,
  postTotemOrderController,
} from './orders.controller.js';

const totemRoutes = Router();

// GET /api/totem/products — Catálogo público de produtos ativos
totemRoutes.get('/products', async (_req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE is_active = true ORDER BY category, name'
    );
    return res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Erro ao listar produtos no totem:', error);
    return res.status(500).json({ error: 'Erro ao carregar produtos.' });
  }
});

// GET /api/totem/tables — Mesas ativas para seleção no Totem
totemRoutes.get('/tables', getTablesController);

// POST /api/totem/orders — Criação pública de pedido pelo Totem (createdBy: null)
totemRoutes.post('/orders', postTotemOrderController);

export { totemRoutes };