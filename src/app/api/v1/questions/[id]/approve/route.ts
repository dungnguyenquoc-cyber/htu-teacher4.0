import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const existing = await prisma.question.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
  });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy câu hỏi.');

  const updated = await prisma.question.update({
    where: { id },
    data: { reviewStatus: 'approved' },
    include: { questionType: true },
  });

  return apiSuccess({ question: updated });
}
