import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const createEventSchema = z.object({
  title: z.string().trim().min(1, 'Tiêu đề sự kiện không được để trống').max(255),
  type: z.enum(['teaching', 'meeting', 'observation', 'exam', 'training', 'personal', 'deadline']).default('personal'),
  startAt: z.string(),
  endAt: z.string(),
  location: z.string().max(200).optional(),
  description: z.string().max(1000).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const events = await prisma.calendarEvent.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { startAt: 'asc' },
    take: 100,
  });

  return apiSuccess({ events });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
  }

  let calendar = await prisma.calendar.findFirst({
    where: { ownerId: user.id, calendarType: 'personal' },
  });
  if (!calendar) {
    calendar = await prisma.calendar.create({
      data: {
        ownerId: user.id,
        name: 'Lịch cá nhân',
        calendarType: 'personal',
        timezone: user.timezone,
      },
    });
  }

  const event = await prisma.calendarEvent.create({
    data: {
      calendarId: calendar.id,
      ownerId: user.id,
      type: parsed.data.type,
      title: parsed.data.title,
      description: parsed.data.description,
      location: parsed.data.location,
      startAt: new Date(parsed.data.startAt),
      endAt: new Date(parsed.data.endAt),
    },
  });

  return apiSuccess({ event }, 201);
}
