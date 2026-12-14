import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';
import { AiGatewayError, generateWithAiGateway } from '@/lib/ai-gateway';

const generateSchema = z.object({
  educationLevel: z.enum(['Mầm non', 'Tiểu học', 'THCS', 'THPT']),
  gradeOrAge: z.string().trim().min(1, 'Vui lòng nhập lớp hoặc độ tuổi').max(80),
  subjectOrDomain: z.string().trim().min(1, 'Vui lòng nhập môn học hoặc lĩnh vực').max(120),
  topic: z.string().trim().min(2, 'Vui lòng nhập tên bài hoặc chủ đề').max(255),
  goals: z.string().max(1000).optional(),
  duration: z.string().max(80).optional(),
  materialTypeId: z.string().uuid(),
});

const packageOutputSchema = z.object({
  ideaAndGoals: z.array(z.string()).min(1),
  outline: z.array(z.string()).min(1),
  externalPrompts: z.array(
    z.object({
      tool: z.string(),
      title: z.string(),
      prompt: z.string(),
    })
  ).min(1),
  recommendedTools: z.array(
    z.object({
      name: z.string(),
      steps: z.array(z.string()),
    })
  ),
  digitalCompetencies: z.array(z.string()),
  safetyNotes: z.array(z.string()),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Thông tin bài dạy chưa đầy đủ.');
  }

  const materialType = await prisma.materialType.findFirst({
    where: { id: parsed.data.materialTypeId, isActive: true },
  });
  if (!materialType) return apiError(404, 'NOT_FOUND', 'Không tìm thấy loại học liệu.');

  // Filter tools by educationLevel & materialTypeId to minimize tokens
  const allActiveTools = await prisma.contentTool.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });

  const filteredTools = allActiveTools
    .filter((t) => {
      const levels = Array.isArray(t.educationLevels) ? (t.educationLevels as string[]) : [];
      const mtIds = Array.isArray(t.materialTypeIds) ? (t.materialTypeIds as string[]) : [];
      const levelOk = levels.length === 0 || levels.includes(parsed.data.educationLevel);
      const mtOk = mtIds.length === 0 || mtIds.includes(materialType.id);
      return levelOk && mtOk;
    })
    .slice(0, 6);

  const toolsSummary = filteredTools.map((t) => `- ${t.name} (${t.url}): ${t.description}`).join('\n');

  const sysPromptRow = await prisma.promptSample.findFirst({
    where: { title: 'SYSTEM_DESIGN_PACKAGE' },
  });

  const baseSystemPrompt =
    sysPromptRow?.promptContent ||
    'Bạn là chuyên gia thiết kế học liệu số. Trả về DUY NHẤT JSON hợp lệ (không markdown) gồm: ideaAndGoals (3-5 ý ngắn), outline (khung cấu trúc ngắn), externalPrompts (2-4 prompt mẫu gồm tool, title, prompt), recommendedTools (1-3 công cụ từ danh sách kèm steps ngắn), digitalCompetencies (theo TT 02/2025, CV 3456), safetyNotes (an toàn số, bản quyền, lứa tuổi). Tuyệt đối không sinh nội dung đầy đủ của slide hay video.';

  const systemPrompt = `${baseSystemPrompt}${materialType.aiGuidance ? `\nHướng dẫn loại học liệu: ${materialType.aiGuidance}` : ''}`;

  const userPrompt = [
    `Cấp học: ${parsed.data.educationLevel} | Lớp/Độ tuổi: ${parsed.data.gradeOrAge} | ${parsed.data.educationLevel === 'Mầm non' ? 'Lĩnh vực phát triển' : 'Môn học'}: ${parsed.data.subjectOrDomain}`,
    `Tên bài/Chủ đề: ${parsed.data.topic}`,
    parsed.data.duration ? `Thời lượng: ${parsed.data.duration}` : '',
    parsed.data.goals ? `Mục tiêu/Ghi chú: ${parsed.data.goals}` : '',
    `Loại học liệu: ${materialType.name}`,
    toolsSummary ? `Công cụ phù hợp (chọn 1-3 công cụ từ đây):\n${toolsSummary}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const aiRes = await generateWithAiGateway({
      userId: user.id,
      moduleCode: 'content-creator',
      taskType: 'generate_design_package',
      systemPrompt,
      userPrompt,
      temperature: 0.5,
      maxOutputTokens: 1800,
    });

    const cleaned = aiRes.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const rawJson = JSON.parse(cleaned);
    const validated = packageOutputSchema.safeParse(rawJson);
    if (!validated.success) {
      return apiError(502, 'AI_INVALID_JSON', 'AI trả về cấu trúc gói thiết kế chưa hợp lệ. Vui lòng thử lại.');
    }

    return apiSuccess({
      packageJson: validated.data,
      matchedTools: filteredTools.map((t) => ({ id: t.id, name: t.name, url: t.url })),
      jobId: aiRes.jobId,
    });
  } catch (err) {
    if (err instanceof AiGatewayError) {
      return apiError(err.status, err.code, err.message);
    }
    return apiError(502, 'AI_PARSE_ERROR', 'Không thể phân tích kết quả từ AI. Vui lòng thử lại.');
  }
}
