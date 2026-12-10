import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const createSlotSchema = z.object({
  weekday: z.number().int().min(2).max(8), // Thứ 2 -> Chủ nhật (8)
  periodNo: z.number().int().min(1).max(12),
  startTime: z.string().max(10),
  endTime: z.string().max(10),
  room: z.string().max(50).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const slots = await prisma.timetableSlot.findMany({
    where: { ownerId: user.id },
    orderBy: [{ weekday: 'asc' }, { periodNo: 'asc' }],
  });

  return apiSuccess({ slots });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createSlotSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu tiết dạy không hợp lệ.');

  const slot = await prisma.timetableSlot.create({
    data: {
      ownerId: user.id,
      ...parsed.data,
    },
  });

  return apiSuccess({ slot }, 201);
}
