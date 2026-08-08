import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from '../utils/errors';
import { getPermissionsForRole } from '../auth/permissions';
import { writeAuditLog } from './audit.service';

export async function login(email: string, password: string, ipAddress?: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

  if (!user || !user.isActive) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );

  await writeAuditLog({
    userId: user.id,
    role: user.role,
    action: 'LOGIN',
    module: 'AUTH',
    entityType: 'User',
    entityId: user.id,
    description: `${user.name} logged in`,
    ipAddress,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: getPermissionsForRole(user.role),
    },
  };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
    },
  });
  if (!user) throw new NotFoundError('User not found');
  if (!user.isActive) throw new UnauthorizedError('Authentication required');
  return {
    ...user,
    permissions: getPermissionsForRole(user.role),
  };
}

export async function listUsers() {
  return prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!user) throw new NotFoundError('User not found');
  return user;
}

export async function createUser(
  data: { name: string; email: string; password: string; role: Role },
  actor: { id: string; role: Role; name: string }
) {
  const email = data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ConflictError('Email already exists');
  if (!data.password || data.password.length < 6) {
    throw new ValidationError('Password must be at least 6 characters');
  }

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email,
      password: await bcrypt.hash(data.password, 10),
      role: data.role,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'CREATE_USER',
    module: 'USERS',
    entityType: 'User',
    entityId: user.id,
    description: `${actor.name} created user ${user.name} (${user.role})`,
  });

  return user;
}

export async function updateUser(
  id: string,
  data: Partial<{ name: string; email: string; role: Role; isActive: boolean; password: string }>,
  actor: { id: string; role: Role; name: string }
) {
  const existing = await getUserById(id);

  if (data.email) {
    const email = data.email.toLowerCase();
    const clash = await prisma.user.findFirst({ where: { email, NOT: { id } } });
    if (clash) throw new ConflictError('Email already exists');
    data.email = email;
  }

  const passwordHash = data.password ? await bcrypt.hash(data.password, 10) : undefined;

  const user = await prisma.user.update({
    where: { id },
    data: {
      name: data.name,
      email: data.email,
      role: data.role,
      isActive: data.isActive,
      password: passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  const action = data.role && data.role !== existing.role ? 'ROLE_CHANGED' : 'UPDATE_USER';
  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action,
    module: 'USERS',
    entityType: 'User',
    entityId: user.id,
    description: `${actor.name} updated user ${user.name}`,
    metadata: {
      previousRole: existing.role,
      newRole: user.role,
      isActive: user.isActive,
    },
  });

  return user;
}
