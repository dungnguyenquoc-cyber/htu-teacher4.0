import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';

export async function GET() {
  const prompts = await prisma.promptSample.findMany({
    where: {
      isActive: true,
      title: { not: 'SYSTEM_DESIGN_PACKAGE' },
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return apiSuccess({ prompts });
}
