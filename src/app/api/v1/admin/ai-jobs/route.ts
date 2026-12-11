import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';

export async function GET(req: NextRequest) {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const status = req.nextUrl.searchParams.get('status') || '';
  const moduleCode = req.nextUrl.searchParams.get('moduleCode') || '';

  const jobs = await prisma.aiJob.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(moduleCode ? { moduleCode } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      user: { select: { id: true, email: true } },
      model: { select: { code: true, displayName: true } },
    },
  });

  return apiSuccess({
    jobs: jobs.map((j) => ({
      id: j.id,
      userEmail: j.user?.email ?? 'system',
      moduleCode: j.moduleCode,
      taskType: j.taskType,
      modelCode: j.model?.code ?? '-',
      status: j.status,
      inputTokens: j.inputTokens,
      outputTokens: j.outputTokens,
      errorCode: j.errorCode,
      errorMessage: j.errorMessage ? j.errorMessage.slice(0, 200) : null,
      startedAt: j.startedAt,
      finishedAt: j.finishedAt,
      createdAt: j.createdAt,
    })),
  });
}
