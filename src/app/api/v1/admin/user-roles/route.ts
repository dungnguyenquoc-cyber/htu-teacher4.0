import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const schema = z.object({
  userId: z.string().uuid(),
  roleCode: z.enum(['teacher', 'platform_admin']),
  action: z.enum(['grant', 'revoke']),
});

export async function POST(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu phân quyền không hợp lệ.');
  }

  const role = await prisma.role.findUnique({ where: { code: parsed.data.roleCode } });
  if (!role) return apiError(404, 'ROLE_NOT_FOUND', 'Không tìm thấy vai trò.');

  if (parsed.data.action === 'revoke' && parsed.data.roleCode === 'platform_admin') {
    const adminCount = await prisma.userRole.count({
      where: { roleId: role.id, scopeType: 'platform' },
    });
    if (adminCount <= 1) {
      return apiError(400, 'LAST_ADMIN_PROTECTED', 'Không thể thu hồi vai trò Platform Admin cuối cùng của hệ thống.');
    }
  }

  if (parsed.data.action === 'grant') {
    const existing = await prisma.userRole.findFirst({
      where: { userId: parsed.data.userId, roleId: role.id, scopeType: 'platform' },
    });
    if (!existing) {
      await prisma.userRole.create({
        data: {
          userId: parsed.data.userId,
          roleId: role.id,
          scopeType: 'platform',
          grantedBy: adminUser.id,
        },
      });
    }
  } else {
    await prisma.userRole.deleteMany({
      where: { userId: parsed.data.userId, roleId: role.id, scopeType: 'platform' },
    });
  }

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: `admin.role.${parsed.data.action}`,
    resourceType: 'user',
    resourceId: parsed.data.userId,
    metadata: { roleCode: parsed.data.roleCode },
  });

  return apiSuccess({ ok: true });
}
