import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const updatePlanSchema = z.object({
  title: z.string().trim().min(2).max(255).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  content: z.record(z.unknown()).optional(),
  changeSummary: z.string().max(300).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const plan = await prisma.plan.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
    include: {
      templateVersion: { include: { template: true } },
      versions: { orderBy: { versionNo: 'desc' }, take: 20 },
    },
  });

  if (!plan) return apiError(404, 'NOT_FOUND', 'Không tìm thấy kế hoạch.');
  return apiSuccess({ plan });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const existing = await prisma.plan.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
  });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy kế hoạch.');

  const body = await req.json().catch(() => ({}));
  const parsed = updatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu cập nhật không hợp lệ.');
  }

  const nextVersionNo = existing.currentVersionNo + 1;
  const nextContent = (parsed.data.content ?? existing.content) as Prisma.InputJsonValue;

  const updated = await prisma.$transaction(async (tx) => {
    const plan = await tx.plan.update({
      where: { id },
      data: {
        title: parsed.data.title ?? existing.title,
        status: parsed.data.status ?? existing.status,
        content: nextContent,
        currentVersionNo: nextVersionNo,
      },
      include: {
        templateVersion: { include: { template: true } },
      },
    });

    await tx.planVersion.create({
      data: {
        planId: id,
        versionNo: nextVersionNo,
        content: nextContent,
        changeSummary: parsed.data.changeSummary || `Lưu phiên bản v${nextVersionNo}`,
        createdBy: user.id,
      },
    });

    return plan;
  });

  return apiSuccess({ plan: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const existing = await prisma.plan.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
  });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy kế hoạch.');

  await prisma.plan.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return apiSuccess({ ok: true });
}
