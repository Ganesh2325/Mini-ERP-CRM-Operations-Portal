import { Router } from 'express';
import * as challanController from '../controllers/challan.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';
import { createChallanSchema } from '../validators/schemas';

const router = Router();
router.use(authenticate);

router.get('/', requirePermission('challan:read'), challanController.listChallans);
router.get('/:id', requirePermission('challan:read'), challanController.getChallan);
router.post(
  '/',
  requirePermission('challan:create'),
  validateBody(createChallanSchema),
  challanController.createChallan
);
router.post('/:id/confirm', requirePermission('challan:confirm'), challanController.confirmChallan);
router.post('/:id/cancel', requirePermission('challan:cancel'), challanController.cancelChallan);

export default router;
