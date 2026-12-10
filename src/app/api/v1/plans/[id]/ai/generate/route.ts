import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';
import { AiGatewayError, generateWithAiGateway } from '@/lib/ai-gateway';

const aiGenSchema = z.object({
  topic: z.string().trim().min(2).max(300),
  subject: z.string().trim().min(1).max(100),
  grade: z.string().trim().min(1).max(50),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const plan = await prisma.plan.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
    include: { templateVersion: { include: { template: true } } },
  });
  if (!plan) return apiError(404, 'NOT_FOUND', 'Không tìm thấy kế hoạch.');

  const body = await req.json().catch(() => ({}));
  const parsed = aiGenSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', 'Vui lòng nhập đầy đủ chủ đề, môn học và khối lớp.');
  }

  const templateCode = plan.templateVersion.template.code;
  const systemPrompt =
    templateCode === 'PL3_GV'
      ? 'Bạn là chuyên gia sư phạm. Hãy trả về JSON hợp lệ (chỉ JSON, không markdown) cho Kế hoạch giáo dục cá nhân PL III với các trường: schoolName, department, teacherName, subject, grade, schoolYear, items (mảng 3-5 bài học gồm lessonTitle, periods, week, equipment).'
      : 'Bạn là chuyên gia sư phạm. Hãy trả về JSON hợp lệ (chỉ JSON, không markdown) cho Kế hoạch bài dạy PL IV (Công văn 5512) với các trường: lessonTitle, subject, grade, durationPeriods, materials, objectives { knowledge, competencies, qualities }, activities (mảng 4 hoạt động: Khởi động, Hình thành kiến thức, Luyện tập, Vận dụng; mỗi hoạt động gồm name, goal, process, product).';

  const userPrompt = `Chủ đề/Bài học: ${parsed.data.topic}. Môn: ${parsed.data.subject}. Lớp: ${parsed.data.grade}. Giáo viên: ${user.fullName}.`;

  try {
    const aiRes = await generateWithAiGateway({
      userId: user.id,
      moduleCode: 'lesson-plan',
      taskType: `generate_${templateCode}`,
      systemPrompt,
      userPrompt,
      temperature: 0.5,
    });

    const cleaned = aiRes.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const generatedJson = JSON.parse(cleaned);

    const nextVersionNo = plan.currentVersionNo + 1;
    const updated = await prisma.$transaction(async (tx) => {
      // Never auto-publish AI content; keep status as draft
      const p = await tx.plan.update({
        where: { id },
        data: {
          status: 'draft',
          aiAssisted: true,
          content: generatedJson as Prisma.InputJsonValue,
          currentVersionNo: nextVersionNo,
        },
        include: { templateVersion: { include: { template: true } } },
      });

      await tx.planVersion.create({
        data: {
          planId: id,
          versionNo: nextVersionNo,
          content: generatedJson as Prisma.InputJsonValue,
          changeSummary: 'Bản nháp do AI gợi ý (chờ giáo viên duyệt)',
          createdBy: user.id,
        },
      });

      return p;
    });

    return apiSuccess({ plan: updated, jobId: aiRes.jobId });
  } catch (err) {
    if (err instanceof AiGatewayError) {
      return apiError(err.status, err.code, err.message);
    }
    return apiError(502, 'AI_PARSE_ERROR', 'AI trả về định dạng chưa hợp lệ. Dữ liệu cũ vẫn được giữ nguyên.');
  }
}
