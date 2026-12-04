import { Router } from 'express';
import { getSalesReportController } from './reports.controller.js';
import { authenticateToken } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/authorize.middleware.js';
import { permissions } from '../../shared/permissions.js';

const router = Router();

router.use(authenticateToken);

router.get(
  '/sales',
  authorizeRoles(...permissions.reports),
  getSalesReportController,
);

export { router as reportsRoutes };
