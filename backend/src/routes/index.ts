import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();

router.get('/health', dashboardController.health);

router.get('/dashboard', authenticate, dashboardController.getDashboard);

router.get(
  '/audit-logs',
  authenticate,
  requirePermission('audit:read'),
  dashboardController.listAuditLogs
);
router.get(
  '/audit-logs/:id',
  authenticate,
  requirePermission('audit:read'),
  dashboardController.getAuditLog
);

export default router;
