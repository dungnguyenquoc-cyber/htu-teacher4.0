import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const existing = await prisma.designPackage.findFirst({ where: { id, ownerId: user.id } });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy gói thiết kế.');

  await prisma.designPackage.delete({ where: { id } });
  return apiSuccess({ ok: true });
}
