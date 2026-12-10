import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const createPlanSchema = z.object({
  templateCode: z.enum(['PL3_GV', 'PL4_KHBD']),
  title: z.string().trim().min(2, 'Tiêu đề kế hoạch không được để trống').max(255),
  content: z.record(z.unknown()),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const plans = await prisma.plan.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
    include: {
      templateVersion: {
        include: { template: true },
      },
    },
  });

  return apiSuccess({ plans });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createPlanSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
  }

  const template = await prisma.planTemplate.findUnique({
    where: { code: parsed.data.templateCode },
    include: {
      versions: { where: { isPublished: true }, orderBy: { versionNo: 'desc' }, take: 1 },
    },
  });

  const latestVersion = template?.versions[0];
  if (!latestVersion) {
    return apiError(404, 'TEMPLATE_NOT_FOUND', 'Không tìm thấy mẫu kế hoạch.');
  }

  const plan = await prisma.$transaction(async (tx) => {
    const created = await tx.plan.create({
      data: {
        ownerId: user.id,
        templateVersionId: latestVersion.id,
        title: parsed.data.title,
        status: 'draft',
        content: parsed.data.content as Prisma.InputJsonValue,
        currentVersionNo: 1,
      },
      include: {
        templateVersion: { include: { template: true } },
      },
    });

    await tx.planVersion.create({
      data: {
        planId: created.id,
        versionNo: 1,
        content: parsed.data.content as Prisma.InputJsonValue,
        changeSummary: 'Khởi tạo kế hoạch',
        createdBy: user.id,
      },
    });

    return created;
  });

  return apiSuccess({ plan }, 201);
}
