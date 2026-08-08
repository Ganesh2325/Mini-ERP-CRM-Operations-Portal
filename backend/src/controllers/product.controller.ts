import { Request, Response } from 'express';
import * as productService from '../services/product.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../middleware/errorHandler';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  name: req.user!.name,
});

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listProducts({
    search: req.query.search as string | undefined,
    category: req.query.category as string | undefined,
    warehouseId: req.query.warehouseId as string | undefined,
    lowStock: req.query.lowStock as string | undefined,
    page: req.query.page as string | undefined,
    limit: req.query.limit as string | undefined,
  });
  return sendSuccess(res, result, 'Products retrieved');
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.getProductById(req.params.id);
  return sendSuccess(res, product, 'Product retrieved');
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.createProduct(req.body, actorOf(req));
  return sendSuccess(res, product, 'Product created', 201);
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.updateProduct(req.params.id, req.body, actorOf(req));
  return sendSuccess(res, product, 'Product updated');
});

export const listWarehouses = asyncHandler(async (_req: Request, res: Response) => {
  const warehouses = await productService.listWarehouses();
  return sendSuccess(res, warehouses, 'Warehouses retrieved');
});

export const listCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await productService.listCategories();
  return sendSuccess(res, categories, 'Categories retrieved');
});
