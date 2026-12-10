import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const createExamSchema = z.object({
  title: z.string().trim().min(2).max(255),
  questionIds: z.array(z.string()).min(1, 'Chọn ít nhất 1 câu hỏi'),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const exams = await prisma.exam.findMany({
    where: { ownerId: user.id },
    include: { items: { include: { question: true }, orderBy: { sequenceNo: 'asc' } } },
    orderBy: { createdAt: 'desc' },
  });

  return apiSuccess({ exams });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createExamSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
  }

  // Verify ownership of all selected questions
  const ownedQuestions = await prisma.question.findMany({
    where: { id: { in: parsed.data.questionIds }, ownerId: user.id, deletedAt: null },
  });
  if (ownedQuestions.length !== parsed.data.questionIds.length) {
    return apiError(403, 'FORBIDDEN', 'Có câu hỏi không thuộc quyền sở hữu của bạn.');
  }

  const exam = await prisma.exam.create({
    data: {
      ownerId: user.id,
      title: parsed.data.title,
      settings: { durationMinutes: 45 },
      status: 'draft',
      items: {
        create: parsed.data.questionIds.map((qid, idx) => ({
          questionId: qid,
          sequenceNo: idx + 1,
          points: 1,
        })),
      },
    },
    include: { items: { include: { question: true }, orderBy: { sequenceNo: 'asc' } } },
  });

  return apiSuccess({ exam }, 201);
}
