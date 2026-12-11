import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
      orderBy: { code: 'asc' },
    }),
    prisma.permission.findMany({ orderBy: { moduleCode: 'asc' } }),
  ]);

  return apiSuccess({ roles, permissions });
}
