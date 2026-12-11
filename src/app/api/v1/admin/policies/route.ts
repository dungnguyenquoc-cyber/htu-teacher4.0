import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const schema = z.object({
  code: z.string().trim().min(2).max(80),
  docNumber: z.string().trim().min(2).max(120),
  title: z.string().trim().min(2).max(255),
  issuer: z.string().trim().min(2).max(150),
  issuedDate: z.string().max(50).optional(),
  summary: z.string().trim().min(5),
  downloadUrl: z.string().trim().min(1).max(500),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user || !user.roles.includes('platform_admin')) {
    return apiError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới có quyền truy cập.');
  }
  const policies = await prisma.policyDocument.findMany({ orderBy: { createdAt: 'desc' } });
  return apiSuccess({ policies });
}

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
  const policy = await prisma.policyDocument.create({
    data: {
      ...parsed.data,
      status: 'published',
    },
  });
  return apiSuccess({ policy }, 201);
}
