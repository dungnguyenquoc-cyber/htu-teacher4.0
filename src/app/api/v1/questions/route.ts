import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const createQuestionSchema = z.object({
  questionTypeCode: z.string().default('single_choice'),
  prompt: z.string().trim().min(3, 'Nội dung câu hỏi quá ngắn'),
  options: z.array(z.string()).optional(),
  answer: z.string().optional(),
  explanation: z.string().optional(),
  cognitiveLevel: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const status = req.nextUrl.searchParams.get('status');
  const questions = await prisma.question.findMany({
    where: {
      ownerId: user.id,
      deletedAt: null,
      ...(status ? { reviewStatus: status } : {}),
    },
    include: { questionType: true },
    orderBy: { updatedAt: 'desc' },
    take: 100,
  });

  return apiSuccess({ questions });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
  }

  const qt = await prisma.questionType.findUnique({ where: { code: parsed.data.questionTypeCode } });
  if (!qt) return apiError(404, 'TYPE_NOT_FOUND', 'Không tìm thấy loại câu hỏi.');

  const content = {
    prompt: parsed.data.prompt,
    options: parsed.data.options ?? [],
    answer: parsed.data.answer ?? '',
    explanation: parsed.data.explanation ?? '',
  };

  const question = await prisma.question.create({
    data: {
      ownerId: user.id,
      questionTypeId: qt.id,
      cognitiveLevel: parsed.data.cognitiveLevel || 'understand',
      content: content as Prisma.InputJsonValue,
      source: 'manual',
      reviewStatus: 'draft',
      visibility: 'private',
    },
    include: { questionType: true },
  });

  return apiSuccess({ question }, 201);
}
