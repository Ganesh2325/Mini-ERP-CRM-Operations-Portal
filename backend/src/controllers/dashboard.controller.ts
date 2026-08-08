import { Request, Response } from 'express';
import * as dashboardService from '../services/dashboard.service';
import * as auditService from '../services/audit.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../middleware/errorHandler';
import { prisma } from '../config/prisma';
import { NotFoundError } from '../utils/errors';

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await dashboardService.getDashboardForRole(req.user!.role, req.user!.id);
  return sendSuccess(res, data, 'Dashboard retrieved');
});

export const health = asyncHandler(async (_req: Request, res: Response) => {
  await prisma.$queryRaw`SELECT 1`;
  return sendSuccess(res, { status: 'ok' }, 'API is healthy');
});

export const listAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const result = await auditService.listAuditLogs({
    search: req.query.search as string | undefined,
    role: req.query.role as string | undefined,
    module: req.query.module as string | undefined,
    action: req.query.action as string | undefined,
    from: req.query.from as string | undefined,
    to: req.query.to as string | undefined,
    page: req.query.page as string | undefined,
    limit: req.query.limit as string | undefined,
  });
  return sendSuccess(res, result, 'Audit logs retrieved');
});

export const getAuditLog = asyncHandler(async (req: Request, res: Response) => {
  const log = await auditService.getAuditLogById(req.params.id);
  if (!log) throw new NotFoundError('Audit log not found');
  return sendSuccess(res, log, 'Audit log retrieved');
});
