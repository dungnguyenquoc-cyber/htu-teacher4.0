import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const feedbackSchema = z.object({
  rating: z.number().int().min(-1).max(5),
  feedbackText: z.string().max(1000).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const msg = await prisma.chatMessage.findFirst({
    where: { id, session: { ownerId: user.id } },
  });
  if (!msg) return apiError(404, 'NOT_FOUND', 'Không tìm thấy tin nhắn.');

  const body = await req.json().catch(() => ({}));
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu đánh giá không hợp lệ.');

  const feedback = await prisma.messageFeedback.create({
    data: {
      messageId: id,
      userId: user.id,
      rating: parsed.data.rating,
      feedbackText: parsed.data.feedbackText,
    },
  });

  return apiSuccess({ feedback }, 201);
}
