import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const createSessionSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  moduleCode: z.string().trim().max(50).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const sessions = await prisma.chatSession.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
    take: 50,
  });

  return apiSuccess({ sessions });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.');
  }

  const session = await prisma.chatSession.create({
    data: {
      ownerId: user.id,
      moduleCode: parsed.data.moduleCode || 'ai-qa',
      title: parsed.data.title || 'Cuộc trò chuyện mới',
    },
  });

  return apiSuccess({ session }, 201);
}
