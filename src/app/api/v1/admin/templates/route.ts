import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const [planTemplates, promptTemplates] = await Promise.all([
    prisma.planTemplate.findMany({
      include: { versions: { orderBy: { versionNo: 'desc' } } },
      orderBy: { code: 'asc' },
    }),
    prisma.promptTemplate.findMany({
      include: { versions: { orderBy: { versionNo: 'desc' } } },
      orderBy: { code: 'asc' },
    }),
  ]);

  return apiSuccess({ planTemplates, promptTemplates });
}
