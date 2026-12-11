import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const schema = z.object({
  framework: z.enum(['nls', 'atm']),
  code: z.string().trim().min(2).max(50),
  domain: z.string().trim().min(2).max(255),
  component: z.string().trim().min(2).max(255),
  description: z.string().trim().min(2),
  level: z.string().trim().min(1).max(100),
  requirement: z.string().trim().min(2),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !user.roles.includes('platform_admin')) {
    return apiError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới có quyền thao tác.');
  }

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
  }

  const { framework, ...data } = parsed.data;
  if (framework === 'nls') {
    const item = await prisma.digitalCompetencyIndicator.upsert({
      where: { code: data.code },
      update: data,
      create: { ...data, isActive: true },
    });
    return apiSuccess({ item }, 201);
  } else {
    const item = await prisma.cyberSafetyIndicator.upsert({
      where: { code: data.code },
      update: data,
      create: { ...data, isActive: true },
    });
    return apiSuccess({ item }, 201);
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !user.roles.includes('platform_admin')) {
    return apiError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới có quyền thao tác.');
  }

  const framework = req.nextUrl.searchParams.get('framework');
  const id = req.nextUrl.searchParams.get('id');
  if (!id || (framework !== 'nls' && framework !== 'atm')) {
    return apiError(400, 'VALIDATION_ERROR', 'Thiếu tham số framework hoặc id.');
  }

  if (framework === 'nls') {
    await prisma.digitalCompetencyIndicator.delete({ where: { id } });
  } else {
    await prisma.cyberSafetyIndicator.delete({ where: { id } });
  }
  return apiSuccess({ ok: true });
}
