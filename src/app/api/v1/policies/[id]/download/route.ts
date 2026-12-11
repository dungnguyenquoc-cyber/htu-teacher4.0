import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError } from '@/lib/api-response';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const policy = await prisma.policyDocument.findUnique({
    where: { id },
    select: { id: true, docNumber: true, downloadUrl: true, fileData: true },
  });
  if (!policy) return apiError(404, 'NOT_FOUND', 'Không tìm thấy văn bản chính sách.');

  if (policy.fileData) {
    const filename = encodeURIComponent(`${policy.docNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
    return new NextResponse(new Uint8Array(policy.fileData), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
      },
    });
  }

  return NextResponse.redirect(new URL(policy.downloadUrl, req.url));
}
