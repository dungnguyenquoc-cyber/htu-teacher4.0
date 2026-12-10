import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';
import { AiGatewayError, generateWithAiGateway } from '@/lib/ai-gateway';

const sendMessageSchema = z.object({
  content: z.string().trim().min(1, 'Nội dung không được để trống').max(8000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const session = await prisma.chatSession.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
    include: {
      messages: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  });

  if (!session) return apiError(404, 'NOT_FOUND', 'Không tìm thấy phiên hội thoại.');

  const body = await req.json().catch(() => ({}));
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
  }

  // Save user message first so input is never lost on AI failure
  const userMessage = await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      role: 'user',
      content: parsed.data.content,
      status: 'completed',
    },
  });

  // Update session title if it's still default
  if (session.title === 'Cuộc trò chuyện mới') {
    await prisma.chatSession.update({
      where: { id: session.id },
      data: { title: parsed.data.content.slice(0, 80) },
    });
  } else {
    await prisma.chatSession.update({
      where: { id: session.id },
      data: { updatedAt: new Date() },
    });
  }

  const historyContext = session.messages
    .reverse()
    .map((m) => `${m.role === 'user' ? 'Giáo viên' : 'Trợ lý'}: ${m.content}`)
    .join('\n');

  const systemPrompt =
    'Bạn là Trợ lý Sư phạm Giáo viên 4.0 (HT-Tech4.0). Hãy trả lời chính xác, thực tiễn, bằng tiếng Việt, hỗ trợ nghiệp vụ sư phạm, công nghệ dạy học, và tuyệt đối không bịa đặt số hiệu văn bản pháp quy nếu không chắc chắn.';

  const userPrompt = historyContext
    ? `Lịch sử gần đây:\n${historyContext}\n\nCâu hỏi hiện tại của giáo viên:\n${parsed.data.content}`
    : parsed.data.content;

  try {
    const aiResult = await generateWithAiGateway({
      userId: user.id,
      moduleCode: session.moduleCode,
      taskType: 'chat_reply',
      systemPrompt,
      userPrompt,
    });

    const assistantMessage = await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'assistant',
        content: aiResult.text,
        modelCode: aiResult.modelCode,
        tokenInput: aiResult.inputTokens,
        tokenOutput: aiResult.outputTokens,
        status: 'completed',
      },
    });

    return apiSuccess({ userMessage, assistantMessage, jobId: aiResult.jobId }, 201);
  } catch (err) {
    if (err instanceof AiGatewayError) {
      return apiError(err.status, err.code, err.message, { userMessage });
    }
    return apiError(500, 'INTERNAL_ERROR', 'Lỗi hệ thống khi xử lý hội thoại.', { userMessage });
  }
}
