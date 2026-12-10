import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';

export async function GET() {
  const templates = await prisma.planTemplate.findMany({
    where: { isActive: true },
    include: {
      versions: {
        where: { isPublished: true },
        orderBy: { versionNo: 'desc' },
        take: 1,
      },
    },
  });
  return apiSuccess({ templates });
}
