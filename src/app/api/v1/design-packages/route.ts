import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const packages = await prisma.designPackage.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return apiSuccess({ packages });
}

const saveSchema = z.object({
  lessonInfo: z.object({
    educationLevel: z.string().min(1),
    gradeOrAge: z.string().min(1),
    subjectOrDomain: z.string().min(1),
    topic: z.string().min(1),
    goals: z.string().optional(),
    duration: z.string().optional(),
  }),
  materialTypeId: z.string().min(1),
  materialTypeName: z.string().min(1),
  packageJson: z.record(z.unknown()),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu gói thiết kế không hợp lệ.');

  const saved = await prisma.designPackage.create({
    data: {
      ownerId: user.id,
      lessonInfo: parsed.data.lessonInfo as Prisma.InputJsonValue,
      materialTypeId: parsed.data.materialTypeId,
      materialTypeName: parsed.data.materialTypeName,
      packageJson: parsed.data.packageJson as Prisma.InputJsonValue,
    },
  });

  return apiSuccess({ designPackage: saved }, 201);
}
