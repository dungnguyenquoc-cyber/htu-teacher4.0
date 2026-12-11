import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';

export async function GET(req: NextRequest) {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const range = req.nextUrl.searchParams.get('range') || '7d';
  const days = range === 'today' ? 1 : range === '30d' ? 30 : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    activeUsers,
    lockedUsers,
    jobsInRange,
    failedJobsCount,
    recentJobs,
    providers,
    flags,
    quotas,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null, status: 'active' } }),
    prisma.user.count({ where: { deletedAt: null, status: 'locked' } }),
    prisma.aiJob.findMany({
      where: { createdAt: { gte: since } },
      select: { inputTokens: true, outputTokens: true, status: true },
    }),
    prisma.aiJob.count({ where: { createdAt: { gte: since }, status: 'failed' } }),
    prisma.aiJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        user: { select: { id: true, email: true } },
        model: { select: { code: true, displayName: true } },
      },
    }),
    prisma.aiProvider.findMany(),
    prisma.featureFlag.findMany({
      where: { scopeType: 'platform' },
      include: { module: true },
    }),
    prisma.usageQuota.findMany({ take: 50 }),
  ]);

  const totalTokens = jobsInRange.reduce((acc, j) => acc + j.inputTokens + j.outputTokens, 0);
  const alerts: string[] = [];

  const activeProviders = providers.filter((p) => p.isActive);
  if (activeProviders.length === 0) {
    alerts.push('Chưa có nhà cung cấp AI nào đang bật (Active).');
  } else {
    for (const p of activeProviders) {
      if (p.secretRef && !process.env[p.secretRef]) {
        alerts.push(`Nhà cung cấp ${p.name} chưa có khóa bí mật (${p.secretRef}) trong biến môi trường.`);
      }
    }
  }

  const disabledModules = flags.filter((f) => !f.isEnabled).map((f) => f.module.name);
  if (disabledModules.length > 0) {
    alerts.push(`Module đang tắt: ${disabledModules.join(', ')}.`);
  }

  const nearQuota = quotas.filter((q) => q.usedRequests >= Math.floor(q.limitRequests * 0.8));
  if (nearQuota.length > 0) {
    alerts.push(`Có ${nearQuota.length} tài khoản đã dùng >= 80% hạn mức AI trong ngày.`);
  }

  return apiSuccess({
    range,
    summary: {
      totalUsers,
      activeUsers,
      lockedUsers,
      aiRequestsCount: jobsInRange.length,
      failedJobsCount,
      totalTokens,
    },
    alerts,
    recentJobs: recentJobs.map((j) => ({
      id: j.id,
      userEmail: j.user?.email ?? 'system',
      moduleCode: j.moduleCode,
      taskType: j.taskType,
      modelCode: j.model?.code ?? '-',
      status: j.status,
      inputTokens: j.inputTokens,
      outputTokens: j.outputTokens,
      errorCode: j.errorCode,
      createdAt: j.createdAt,
    })),
  });
}
