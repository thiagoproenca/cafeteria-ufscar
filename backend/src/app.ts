import { pool } from './config/database.js';
import express from 'express';
import cors from 'cors';

import { inventoryRoutes } from './modules/inventory/inventory.routes.js';
import { productsRoutes } from './modules/products/products.routes.js';

const app = express();

// middlewares globais
app.use(cors());
app.use(express.json());
app.use('/api/inventory', inventoryRoutes);
app.use('/api/products', productsRoutes);

// rota de verificação
app.get('/health', (_req, res) => {
    res.status(200).json({
        status: 'ok',
        message: 'API da Cafeteria UFSCar está funcionando.',
    });
});

app.get('/health/database', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS current_time');

    res.status(200).json({
      status: 'ok',
      message: 'Conexão com PostgreSQL estabelecida.',
      databaseTime: result.rows[0].current_time,
    });
  } catch (error) {
    console.error('Erro ao consultar o banco:', error);

    res.status(500).json({
      status: 'error',
      message: 'Não foi possível conectar ao PostgreSQL.',
    });
  }
});

export { app };