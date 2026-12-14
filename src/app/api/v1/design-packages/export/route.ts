import { NextRequest, NextResponse } from 'next/server';
import { apiError } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';
import { buildDesignPackageDocxBuffer } from '@/lib/docx-export';

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => null);
  if (!body || !body.lessonInfo || !body.packageJson) {
    return apiError(400, 'VALIDATION_ERROR', 'Thiếu dữ liệu gói thiết kế để xuất DOCX.');
  }

  const buffer = await buildDesignPackageDocxBuffer({
    lessonInfo: body.lessonInfo,
    materialTypeName: String(body.materialTypeName || 'Học liệu số'),
    packageJson: body.packageJson,
  });

  const filename = encodeURIComponent(`Goi-thiet-ke-${body.lessonInfo.topic || 'hoc-lieu'}.docx`);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
    },
  });
}
