import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';
import { buildExamDocxBuffer } from '@/lib/docx-export';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const exam = await prisma.exam.findFirst({
    where: { id, ownerId: user.id },
    include: { items: { include: { question: true }, orderBy: { sequenceNo: 'asc' } } },
  });
  if (!exam) return apiError(404, 'NOT_FOUND', 'Không tìm thấy đề kiểm tra.');

  const items = exam.items.map((it) => {
    const content = (it.question.content ?? {}) as Record<string, unknown>;
    return {
      sequenceNo: it.sequenceNo,
      points: it.points,
      prompt: String(content.prompt || ''),
      options: Array.isArray(content.options) ? content.options.map(String) : undefined,
    };
  });

  const buffer = await buildExamDocxBuffer({ title: exam.title, items });
  const filename = encodeURIComponent(`${exam.title}.docx`);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
    },
  });
}
