import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const httpUrl = z.string().trim().url('URL không hợp lệ').refine(
  (val) => val.startsWith('http://') || val.startsWith('https://'),
  'URL phải bắt đầu bằng http:// hoặc https://'
);

const patchSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().min(2).optional(),
  url: httpUrl.optional(),
  logoUrl: httpUrl.optional().or(z.literal('')).nullable(),
  badgeColor: z.string().optional(),
  educationLevels: z.array(z.string()).optional(),
  materialTypeIds: z.array(z.string()).optional(),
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
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu cập nhật không hợp lệ.');
  }

  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.logoUrl === '') data.logoUrl = null;
  if (parsed.data.educationLevels) data.educationLevels = parsed.data.educationLevels as Prisma.InputJsonValue;
  if (parsed.data.materialTypeIds) data.materialTypeIds = parsed.data.materialTypeIds as Prisma.InputJsonValue;

  const updated = await prisma.contentTool.update({ where: { id }, data });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.content_tool.update',
    resourceType: 'content_tool',
    resourceId: id,
    metadata: { name: updated.name, isActive: updated.isActive },
  });

  return apiSuccess({ tool: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const { id } = await context.params;
  await prisma.contentTool.delete({ where: { id } });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.content_tool.delete',
    resourceType: 'content_tool',
    resourceId: id,
  });

  return apiSuccess({ ok: true });
}
