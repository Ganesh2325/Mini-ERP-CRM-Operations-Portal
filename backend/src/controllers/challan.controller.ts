import { Request, Response } from 'express';
import * as challanService from '../services/challan.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../middleware/errorHandler';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  name: req.user!.name,
});

export const listChallans = asyncHandler(async (req: Request, res: Response) => {
  const result = await challanService.listChallans({
    search: req.query.search as string | undefined,
    status: req.query.status as string | undefined,
    customerId: req.query.customerId as string | undefined,
    from: req.query.from as string | undefined,
    to: req.query.to as string | undefined,
    page: req.query.page as string | undefined,
    limit: req.query.limit as string | undefined,
  });
  return sendSuccess(res, result, 'Challans retrieved');
});

export const getChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await challanService.getChallanById(req.params.id);
  return sendSuccess(res, challan, 'Challan retrieved');
});

export const createChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await challanService.createChallan(actorOf(req), req.body);
  return sendSuccess(res, challan, 'Challan created as draft', 201);
});

export const confirmChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await challanService.confirmChallan(req.params.id, actorOf(req));
  return sendSuccess(res, challan, 'Challan confirmed and stock updated');
});

export const cancelChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await challanService.cancelChallan(req.params.id, actorOf(req));
  return sendSuccess(res, challan, 'Challan cancelled');
});
