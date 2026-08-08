import { Request, Response } from 'express';
import * as stockService from '../services/stock.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../middleware/errorHandler';

export const listMovements = asyncHandler(async (req: Request, res: Response) => {
  const result = await stockService.listStockMovements({
    productId: req.query.productId as string | undefined,
    movementType: req.query.movementType as string | undefined,
    from: req.query.from as string | undefined,
    to: req.query.to as string | undefined,
    page: req.query.page as string | undefined,
    limit: req.query.limit as string | undefined,
  });
  return sendSuccess(res, result, 'Stock movements retrieved');
});

export const stockIn = asyncHandler(async (req: Request, res: Response) => {
  const result = await stockService.addStockIn(
    req.body.productId,
    req.body.quantity,
    req.body.reason,
    { id: req.user!.id, role: req.user!.role, name: req.user!.name }
  );
  return sendSuccess(res, result, 'Stock increased', 201);
});
