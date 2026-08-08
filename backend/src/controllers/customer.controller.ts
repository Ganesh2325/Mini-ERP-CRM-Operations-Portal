import { Request, Response } from 'express';
import * as customerService from '../services/customer.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../middleware/errorHandler';

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const result = await customerService.listCustomers({
    search: req.query.search as string | undefined,
    status: req.query.status as string | undefined,
    customerType: req.query.customerType as string | undefined,
    page: req.query.page as string | undefined,
    limit: req.query.limit as string | undefined,
  });
  return sendSuccess(res, result, 'Customers retrieved');
});

export const getCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await customerService.getCustomerById(req.params.id);
  return sendSuccess(res, customer, 'Customer retrieved');
});

export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await customerService.createCustomer(req.body, {
    id: req.user!.id,
    role: req.user!.role,
    name: req.user!.name,
  });
  return sendSuccess(res, customer, 'Customer created', 201);
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body, {
    id: req.user!.id,
    role: req.user!.role,
    name: req.user!.name,
  });
  return sendSuccess(res, customer, 'Customer updated');
});

export const listFollowUps = asyncHandler(async (req: Request, res: Response) => {
  const followUps = await customerService.listFollowUps(req.params.customerId);
  return sendSuccess(res, followUps, 'Follow-ups retrieved');
});

export const listAllFollowUps = asyncHandler(async (req: Request, res: Response) => {
  const result = await customerService.listAllFollowUps({
    bucket: req.query.bucket as string | undefined,
    search: req.query.search as string | undefined,
    page: req.query.page as string | undefined,
    limit: req.query.limit as string | undefined,
  });
  return sendSuccess(res, result, 'Follow-ups retrieved');
});

export const createFollowUp = asyncHandler(async (req: Request, res: Response) => {
  const followUp = await customerService.createFollowUp(
    req.params.customerId,
    req.user!.id,
    req.body,
    { id: req.user!.id, role: req.user!.role, name: req.user!.name }
  );
  return sendSuccess(res, followUp, 'Follow-up created', 201);
});
