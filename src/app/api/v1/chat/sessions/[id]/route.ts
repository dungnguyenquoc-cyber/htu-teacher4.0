import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const session = await prisma.chatSession.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
        include: { feedbacks: { where: { userId: user.id } } },
      },
    },
  });

  if (!session) return apiError(404, 'NOT_FOUND', 'Không tìm thấy phiên hội thoại.');
  return apiSuccess({ session });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const existing = await prisma.chatSession.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
  });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy phiên hội thoại.');

  await prisma.chatSession.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return apiSuccess({ ok: true });
}
