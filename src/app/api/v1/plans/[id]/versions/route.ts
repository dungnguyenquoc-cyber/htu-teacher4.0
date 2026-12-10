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
  const plan = await prisma.plan.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
  });
  if (!plan) return apiError(404, 'NOT_FOUND', 'Không tìm thấy kế hoạch.');

  const versions = await prisma.planVersion.findMany({
    where: { planId: id },
    orderBy: { versionNo: 'desc' },
  });

  return apiSuccess({ versions });
}
