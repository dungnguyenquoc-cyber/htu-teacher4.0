import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const patchSchema = z.object({
  code: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().min(2).optional(),
  icon: z.string().optional(),
  educationLevels: z.array(z.string()).optional(),
  aiGuidance: z.string().optional().nullable(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu cập nhật không hợp lệ.');

  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.educationLevels) data.educationLevels = parsed.data.educationLevels as Prisma.InputJsonValue;

  const updated = await prisma.materialType.update({ where: { id }, data });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.material_type.update',
    resourceType: 'material_type',
    resourceId: id,
    metadata: { name: updated.name, isActive: updated.isActive },
  });

  return apiSuccess({ materialType: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const { id } = await context.params;
  await prisma.materialType.delete({ where: { id } });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.material_type.delete',
    resourceType: 'material_type',
    resourceId: id,
  });

  return apiSuccess({ ok: true });
}
