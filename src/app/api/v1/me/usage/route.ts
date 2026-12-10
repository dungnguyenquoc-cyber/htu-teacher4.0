import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const quota = await prisma.usageQuota.findFirst({
    where: { scopeType: 'user', scopeId: user.id, period: 'daily' },
  });

  return apiSuccess({
    usage: quota ?? {
      period: 'daily',
      limitRequests: 50,
      limitTokens: 150000,
      usedRequests: 0,
      usedTokens: 0,
    },
  });
}
