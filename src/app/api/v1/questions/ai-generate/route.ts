import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';
import { AiGatewayError, generateWithAiGateway } from '@/lib/ai-gateway';

const schema = z.object({
  topic: z.string().trim().min(2).max(300),
  count: z.number().int().min(1).max(10).default(3),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Vui lòng nhập chủ đề hợp lệ.');

  const qt = await prisma.questionType.findUnique({ where: { code: 'single_choice' } });
  if (!qt) return apiError(404, 'TYPE_NOT_FOUND', 'Chưa cấu hình loại câu hỏi.');

  try {
    const aiRes = await generateWithAiGateway({
      userId: user.id,
      moduleCode: 'content-creator',
      taskType: 'generate_questions',
      systemPrompt:
        'Bạn là trợ lý soạn câu hỏi kiểm tra. Trả về đúng một JSON array (không markdown) gồm các object: { prompt, options: ["A. ...", "B. ...", "C. ...", "D. ..."], answer: "A", explanation: "..." }.',
      userPrompt: `Tạo ${parsed.data.count} câu hỏi trắc nghiệm bằng tiếng Việt về chủ đề: ${parsed.data.topic}.`,
    });

    const cleaned = aiRes.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const list = JSON.parse(cleaned);
    if (!Array.isArray(list)) throw new Error('Invalid array');

    const created = await Promise.all(
      list.slice(0, 10).map((item: Record<string, unknown>) =>
        prisma.question.create({
          data: {
            ownerId: user.id,
            questionTypeId: qt.id,
            cognitiveLevel: 'understand',
            content: item as Prisma.InputJsonValue,
            source: 'ai',
            reviewStatus: 'draft', // Teacher must approve before adding to exam
            visibility: 'private',
          },
          include: { questionType: true },
        })
      )
    );

    return apiSuccess({ questions: created, jobId: aiRes.jobId }, 201);
  } catch (err) {
    if (err instanceof AiGatewayError) {
      return apiError(err.status, err.code, err.message);
    }
    return apiError(502, 'AI_PARSE_ERROR', 'AI trả về định dạng chưa hợp lệ.');
  }
}
