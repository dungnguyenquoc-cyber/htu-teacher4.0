import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const patchSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  category: z.string().trim().min(2).max(100).optional(),
  shortDesc: z.string().max(1000).nullable().optional(),
  promptContent: z.string().trim().min(5).optional(),
  exampleOutput: z.string().nullable().optional(),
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

  const updated = await prisma.promptSample.update({
    where: { id },
    data: parsed.data,
  });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.prompt_sample.update',
    resourceType: 'prompt_sample',
    resourceId: id,
    metadata: { title: updated.title, isActive: updated.isActive },
  });

  return apiSuccess({ prompt: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const { id } = await context.params;
  await prisma.promptSample.delete({ where: { id } });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.prompt_sample.delete',
    resourceType: 'prompt_sample',
    resourceId: id,
  });

  return apiSuccess({ ok: true });
}
