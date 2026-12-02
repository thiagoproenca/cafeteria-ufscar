import { Router } from 'express';
import {
  createEmployeeController,
  deactivateEmployeeController,
  getEmployeeController,
  listEmployeesController,
  updateEmployeeController,
} from './employees.controller.js';

import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('admin'));

router.get('/', listEmployeesController);
router.get('/:id', getEmployeeController);
router.post('/', createEmployeeController);
router.patch('/:id', updateEmployeeController);
router.patch('/:id/deactivate', deactivateEmployeeController);

export { router as employeesRoutes };