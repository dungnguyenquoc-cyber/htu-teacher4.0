import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';

export async function GET(req: NextRequest) {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const q = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const status = req.nextUrl.searchParams.get('status') || '';

  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q } },
              { profile: { fullName: { contains: q } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      email: true,
      status: true,
      emailVerifiedAt: true,
      lastLoginAt: true,
      createdAt: true,
      profile: {
        select: { fullName: true, timezone: true },
      },
      userRoles: {
        select: {
          id: true,
          scopeType: true,
          role: { select: { id: true, code: true, name: true } },
        },
      },
    },
  });

  return apiSuccess({ users });
}
