import { Prisma } from '@prisma/client';
import { getSessionUser } from './auth';
import { apiError } from './api-response';
import { prisma } from './prisma';

export async function requirePlatformAdmin() {
  const user = await getSessionUser();
  if (!user) {
    return { error: apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.'), user: null };
  }
  if (!user.roles.includes('platform_admin')) {
    return {
      error: apiError(403, 'FORBIDDEN', 'Chỉ Platform Admin mới có quyền thực hiện thao tác này.'),
      user: null,
    };
  }
  return { error: null, user };
}

export async function writeAdminAuditLog(params: {
  actorUserId: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorUserId: params.actorUserId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId ?? null,
      scopeType: 'platform',
      metadata: (params.metadata ?? {}) as Prisma.InputJsonValue,
    },
  });
}
