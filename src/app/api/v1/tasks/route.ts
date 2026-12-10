import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Tên công việc không được để trống').max(255),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  dueAt: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const tasks = await prisma.task.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
  });
  return apiSuccess({ tasks });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu công việc không hợp lệ.');

  const task = await prisma.task.create({
    data: {
      ownerId: user.id,
      title: parsed.data.title,
      priority: parsed.data.priority,
      dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
    },
  });
  return apiSuccess({ task }, 201);
}
