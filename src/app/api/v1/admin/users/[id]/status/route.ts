import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const schema = z.object({
  status: z.enum(['active', 'locked']),
  reason: z.string().trim().min(3, 'Vui lòng nhập lý do thao tác (tối thiểu 3 ký tự).').max(300),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const { id } = await context.params;
  if (id === adminUser.id) {
    return apiError(400, 'SELF_LOCK_FORBIDDEN', 'Không thể tự khóa hoặc tự thay đổi trạng thái của chính mình.');
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.deletedAt) {
    return apiError(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
  }

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { status: parsed.data.status },
    select: { id: true, email: true, status: true },
  });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: parsed.data.status === 'locked' ? 'admin.user.lock' : 'admin.user.unlock',
    resourceType: 'user',
    resourceId: id,
    metadata: {
      previousStatus: target.status,
      newStatus: parsed.data.status,
      reason: parsed.data.reason,
    },
  });

  return apiSuccess({ user: updated });
}
