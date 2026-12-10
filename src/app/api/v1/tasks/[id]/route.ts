import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const updateSchema = z.object({
  status: z.enum(['todo', 'doing', 'done', 'cancelled']),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const existing = await prisma.task.findFirst({ where: { id, ownerId: user.id, deletedAt: null } });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy công việc.');

  const body = await req.json().catch(() => ({}));
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Trạng thái không hợp lệ.');

  const task = await prisma.task.update({
    where: { id },
    data: {
      status: parsed.data.status,
      completedAt: parsed.data.status === 'done' ? new Date() : null,
    },
  });
  return apiSuccess({ task });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const existing = await prisma.task.findFirst({ where: { id, ownerId: user.id, deletedAt: null } });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy công việc.');

  await prisma.task.update({ where: { id }, data: { deletedAt: new Date() } });
  return apiSuccess({ ok: true });
}
