import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../middleware/errorHandler';
import { PERMISSION_MATRIX, ROLE_PERMISSIONS } from '../auth/permissions';
import { Role } from '@prisma/client';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(
    req.body.email,
    req.body.password,
    req.ip
  );
  return sendSuccess(res, result, 'Login successful');
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getMe(req.user!.id);
  return sendSuccess(res, user, 'Current user');
});

export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await authService.listUsers();
  return sendSuccess(res, users, 'Users retrieved');
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getUserById(req.params.id);
  return sendSuccess(res, user, 'User retrieved');
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.createUser(req.body, {
    id: req.user!.id,
    role: req.user!.role,
    name: req.user!.name,
  });
  return sendSuccess(res, user, 'User created', 201);
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.updateUser(req.params.id, req.body, {
    id: req.user!.id,
    role: req.user!.role,
    name: req.user!.name,
  });
  return sendSuccess(res, user, 'User updated');
});

export const getRolesMatrix = asyncHandler(async (_req: Request, res: Response) => {
  const roles = Object.values(Role).map((role) => ({
    role,
    permissions: ROLE_PERMISSIONS[role],
  }));
  return sendSuccess(
    res,
    { roles, matrix: PERMISSION_MATRIX },
    'Roles and permissions retrieved'
  );
});
