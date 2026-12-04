import { pool } from './config/database.js';
import express from 'express';
import cors from 'cors';

import { inventoryRoutes } from './modules/inventory/inventory.routes.js';
import { productsRoutes } from './modules/products/products.routes.js';
import { employeesRoutes } from './modules/employees/employees.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { usersRoutes } from './modules/employees/users.routes.js';
import { ordersRoutes } from './modules/orders/orders.routes.js';
import { orderItemsRoutes } from './modules/orders/order-items.routes.js';
import { paymentsRoutes } from './modules/payments/payments.routes.js';
import { totemRoutes } from './modules/orders/totem.routes.js';
import { reportsRoutes } from './modules/reports/reports.routes.js';

const app = express();

// middlewares globais
app.use(cors());
app.use(express.json());

// rotas
app.use('/api/inventory', inventoryRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/employees', employeesRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/orders', orderItemsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/totem', totemRoutes);
app.use('/api/reports', reportsRoutes);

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