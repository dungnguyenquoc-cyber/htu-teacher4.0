import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const quotas = await prisma.usageQuota.findMany({
    orderBy: { usedRequests: 'desc' },
    take: 100,
  });

  const userIds = quotas.map((q) => q.scopeId).filter((id): id is string => !!id);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, email: true, profile: { select: { fullName: true } } },
  });
  const userMap = new Map(users.map((u) => [u.id, u]));

  return apiSuccess({
    quotas: quotas.map((q) => ({
      ...q,
      userEmail: q.scopeId ? userMap.get(q.scopeId)?.email ?? q.scopeId : 'platform',
      userName: q.scopeId ? userMap.get(q.scopeId)?.profile?.fullName ?? '' : 'Toàn nền tảng',
    })),
  });
}

const patchSchema = z.object({
  id: z.string().uuid(),
  limitRequests: z.number().int().min(1).max(10000),
  limitTokens: z.number().int().min(1000).max(10000000),
});

export async function PATCH(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Giá trị hạn mức không hợp lệ.');

  const updated = await prisma.usageQuota.update({
    where: { id: parsed.data.id },
    data: {
      limitRequests: parsed.data.limitRequests,
      limitTokens: parsed.data.limitTokens,
    },
  });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.quota.update',
    resourceType: 'usage_quota',
    resourceId: updated.id,
    metadata: { limitRequests: updated.limitRequests, limitTokens: updated.limitTokens },
  });

  return apiSuccess({ quota: updated });
}
