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
  const existing = await prisma.fileRecord.findFirst({ where: { id, ownerId: user.id, deletedAt: null } });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy tệp.');

  await prisma.fileRecord.update({ where: { id }, data: { deletedAt: new Date() } });
  return apiSuccess({ ok: true });
}
