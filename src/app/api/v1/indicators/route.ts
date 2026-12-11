import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get('type') || 'all';

  const [nls, atm] = await Promise.all([
    type === 'atm'
      ? Promise.resolve([])
      : prisma.digitalCompetencyIndicator.findMany({
          where: { isActive: true },
          orderBy: { code: 'asc' },
        }),
    type === 'nls'
      ? Promise.resolve([])
      : prisma.cyberSafetyIndicator.findMany({
          where: { isActive: true },
          orderBy: { code: 'asc' },
        }),
  ]);

  return apiSuccess({ nls, atm });
}
