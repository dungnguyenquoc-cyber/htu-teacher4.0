import { NextRequest } from 'next/server';
import { z } from 'zod';
import { extractText } from 'unpdf';
import { readFile } from 'fs/promises';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin } from '@/lib/admin-guard';
import { AiGatewayError, generateWithAiGateway } from '@/lib/ai-gateway';

const MAX_PDF_BYTES = 5 * 1024 * 1024;

const summaryJsonSchema = z.object({
  keyPoints: z.array(z.string().min(1)).min(1),
  checklist: z.array(
    z.object({
      id: z.string().min(1),
      text: z.string().min(1),
    })
  ),
  faqs: z.array(
    z.object({
      question: z.string().min(1),
      answer: z.string().min(1),
    })
  ),
});

export async function POST(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  let pdfBytes: Uint8Array | null = null;
  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return apiError(400, 'VALIDATION_ERROR', 'Yêu cầu gửi dữ liệu dạng multipart/form-data.');
  }

  const file = formData.get('file');
  const policyId = String(formData.get('policyId') || '').trim();

  if (file && file instanceof File && file.size > 0) {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return apiError(400, 'INVALID_FILE_TYPE', 'Chỉ hỗ trợ trích xuất từ tệp .pdf.');
    }
    if (file.size > MAX_PDF_BYTES) {
      return apiError(400, 'FILE_TOO_LARGE', 'Tệp PDF vượt quá giới hạn 5MB.');
    }
    pdfBytes = new Uint8Array(await file.arrayBuffer());
  } else if (policyId) {
    const policy = await prisma.policyDocument.findUnique({
      where: { id: policyId },
      select: { fileData: true, downloadUrl: true },
    });
    if (!policy) return apiError(404, 'NOT_FOUND', 'Không tìm thấy văn bản chính sách.');
    if (policy.fileData) {
      pdfBytes = new Uint8Array(policy.fileData);
    } else if (policy.downloadUrl.startsWith('/policies/')) {
      const localPath = path.join(process.cwd(), 'public', policy.downloadUrl);
      const buf = await readFile(localPath).catch(() => null);
      if (buf) pdfBytes = new Uint8Array(buf);
    }
  }

  if (!pdfBytes) {
    return apiError(400, 'NO_PDF', 'Vui lòng tải lên tệp PDF hoặc chọn văn bản đã có tệp PDF.');
  }

  let extractedText = '';
  try {
    const result = await extractText(pdfBytes, { mergePages: true });
    extractedText = (Array.isArray(result.text) ? result.text.join('\n') : String(result.text || '')).trim();
  } catch {
    return apiError(422, 'PDF_EXTRACT_FAILED', 'Không thể đọc nội dung văn bản từ tệp PDF này.');
  }

  if (!extractedText || extractedText.length < 30) {
    return apiError(422, 'PDF_EMPTY_TEXT', 'Tệp PDF không có văn bản (có thể là file scan ảnh). Vui lòng nhập tóm tắt thủ công.');
  }

  const systemPrompt = `Bạn là chuyên gia phân tích văn bản giáo dục Việt Nam. Hãy đọc nội dung văn bản và trả về DUY NHẤT một JSON object hợp lệ (không markdown, không giải thích thêm) theo cấu trúc chính xác:
{
  "keyPoints": ["**Từ khóa:** Nội dung ngắn gọn 1...", "... (3-4 ý cốt lõi)"],
  "checklist": [
    { "id": "c1", "text": "Đầu việc cụ thể giáo viên cần làm 1..." }
  ],
  "faqs": [
    { "question": "Câu hỏi thường gặp 1?", "answer": "Câu trả lời ngắn gọn, chính xác..." }
  ]
}
Yêu cầu: keyPoints có 3-4 ý; checklist có 3-5 đầu việc cụ thể; faqs có 5-7 câu hỏi thường gặp.`;

  try {
    const aiRes = await generateWithAiGateway({
      userId: adminUser.id,
      moduleCode: 'policy-assistant',
      taskType: 'extract_policy_summary_json',
      systemPrompt,
      userPrompt: `Nội dung văn bản PDF (trích đoạn):\n${extractedText.slice(0, 15000)}`,
      temperature: 0.3,
    });

    const cleaned = aiRes.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const rawJson = JSON.parse(cleaned);
    const validated = summaryJsonSchema.safeParse(rawJson);
    if (!validated.success) {
      return apiError(502, 'AI_INVALID_JSON_SCHEMA', 'AI trả về JSON không đúng cấu trúc yêu cầu. Admin có thể chỉnh sửa thủ công bên dưới.');
    }

    return apiSuccess({ summaryJson: validated.data, extractedChars: extractedText.length });
  } catch (err) {
    if (err instanceof AiGatewayError) {
      return apiError(err.status, err.code, err.message);
    }
    return apiError(502, 'AI_PARSE_ERROR', 'Không thể phân tích kết quả JSON từ AI. Vui lòng thử lại hoặc nhập thủ công.');
  }
}
