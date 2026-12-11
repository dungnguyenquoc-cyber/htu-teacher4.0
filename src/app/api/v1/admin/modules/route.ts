import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const modules = await prisma.module.findMany({
    include: {
      featureFlags: { where: { scopeType: 'platform', scopeId: null } },
    },
    orderBy: { code: 'asc' },
  });

  return apiSuccess({
    modules: modules.map((m) => ({
      id: m.id,
      code: m.code,
      name: m.name,
      description: m.description,
      defaultEnabled: m.defaultEnabled,
      flagId: m.featureFlags[0]?.id ?? null,
      isEnabled: m.featureFlags[0]?.isEnabled ?? m.defaultEnabled,
      config: m.featureFlags[0]?.config ?? {},
    })),
  });
}

const patchSchema = z.object({
  moduleId: z.string().uuid(),
  isEnabled: z.boolean(),
});

export async function PATCH(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.');

  const existingFlag = await prisma.featureFlag.findFirst({
    where: { moduleId: parsed.data.moduleId, scopeType: 'platform', scopeId: null },
  });

  if (existingFlag) {
    await prisma.featureFlag.update({
      where: { id: existingFlag.id },
      data: { isEnabled: parsed.data.isEnabled },
    });
  } else {
    await prisma.featureFlag.create({
      data: {
        moduleId: parsed.data.moduleId,
        scopeType: 'platform',
        isEnabled: parsed.data.isEnabled,
        config: {},
      },
    });
  }

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.module.toggle',
    resourceType: 'module',
    resourceId: parsed.data.moduleId,
    metadata: { isEnabled: parsed.data.isEnabled },
  });

  return apiSuccess({ ok: true });
}
