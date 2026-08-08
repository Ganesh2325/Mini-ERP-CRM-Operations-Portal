import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';
import { createProductSchema, updateProductSchema } from '../validators/schemas';

const router = Router();
router.use(authenticate);

router.get('/', requirePermission('product:read'), productController.listProducts);
router.get('/meta/warehouses', requirePermission('product:read'), productController.listWarehouses);
router.get('/meta/categories', requirePermission('product:read'), productController.listCategories);
router.get('/:id', requirePermission('product:read'), productController.getProduct);
router.post(
  '/',
  requirePermission('product:create'),
  validateBody(createProductSchema),
  productController.createProduct
);
router.put(
  '/:id',
  requirePermission('product:update'),
  validateBody(updateProductSchema),
  productController.updateProduct
);

export default router;
