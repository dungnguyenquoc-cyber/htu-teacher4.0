import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || !user.roles.includes('platform_admin')) {
    return apiError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới có quyền thao tác.');
  }
  const { id } = await context.params;
  await prisma.policyDocument.delete({ where: { id } });
  return apiSuccess({ ok: true });
}
