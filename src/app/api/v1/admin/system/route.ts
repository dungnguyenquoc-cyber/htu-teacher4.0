import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';
import { getActiveModel } from '@/lib/ai-gateway';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  let dbStatus = 'connected';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'error';
  }

  const activeModel = await getActiveModel();

  return apiSuccess({
    system: {
      appName: 'HT-EduHub (Giaovien4.0)',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      timezone: 'Asia/Ho_Chi_Minh',
      database: dbStatus,
      uploadMaxBytes: 10 * 1024 * 1024,
      aiDailyLimitDefault: 10,
      aiModelDefault: activeModel.modelCode,
    },
  });
}
