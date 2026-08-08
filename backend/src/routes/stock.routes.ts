import { Router } from 'express';
import * as stockController from '../controllers/stock.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';
import { createWarehouseStockInSchema } from '../validators/schemas';

const router = Router();
router.use(authenticate);

router.get('/movements', requirePermission('stock:movement:read'), stockController.listMovements);
router.post(
  '/in',
  requirePermission('stock:in'),
  validateBody(createWarehouseStockInSchema),
  stockController.stockIn
);

export default router;
