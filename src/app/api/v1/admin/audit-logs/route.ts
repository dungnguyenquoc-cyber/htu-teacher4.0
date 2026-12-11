import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';

export async function GET(req: NextRequest) {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const action = req.nextUrl.searchParams.get('action') || '';
  const resourceType = req.nextUrl.searchParams.get('resourceType') || '';

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(action ? { action: { contains: action } } : {}),
      ...(resourceType ? { resourceType } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      actor: { select: { id: true, email: true } },
    },
  });

  return apiSuccess({ logs });
}
