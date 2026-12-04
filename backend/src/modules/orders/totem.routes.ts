import { Router } from 'express';
import { pool } from '../../config/database.js';

const totemRoutes = Router();

// Lista produtos ativos para o Totem (público)
totemRoutes.get('/products', async (_req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE is_active = true ORDER BY category, name'
    );
    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Erro ao buscar produtos do totem:', error);
    res.status(500).json({ error: 'Erro ao carregar catálogo do totem.' });
  }
});

// Lista mesas ativas para o Totem (público)
totemRoutes.get('/tables', async (_req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM tables WHERE is_active = true ORDER BY number'
    );
    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Erro ao buscar mesas do totem:', error);
    res.status(500).json({ error: 'Erro ao carregar mesas do totem.' });
  }
});

export { totemRoutes };