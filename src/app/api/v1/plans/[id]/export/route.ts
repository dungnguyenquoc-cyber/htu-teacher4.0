import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';
import { buildPlanDocxBuffer } from '@/lib/docx-export';

export async function POST(
  _req: NextRequest,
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

  const buffer = await buildPlanDocxBuffer({
    title: plan.title,
    templateCode: plan.templateVersion.template.code,
    content: (plan.content ?? {}) as Record<string, unknown>,
    teacherName: user.fullName,
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: user.id,
      action: 'plan.export_docx',
      resourceType: 'plan',
      resourceId: plan.id,
      scopeType: 'user',
      scopeId: user.id,
    },
  });

  const safeFilename = encodeURIComponent(`${plan.templateVersion.template.code}-${plan.title}.docx`);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename*=UTF-8''${safeFilename}`,
    },
  });
}
