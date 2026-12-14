import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const createSchema = z.object({
  code: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().min(2),
  icon: z.string().default('sparkles'),
  educationLevels: z.array(z.string()).default([]),
  aiGuidance: z.string().optional().nullable(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const materialTypes = await prisma.materialType.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return apiSuccess({ materialTypes });
}

export async function POST(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const body = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu loại học liệu không hợp lệ.');
  }

  const materialType = await prisma.materialType.create({
    data: {
      code: parsed.data.code,
      name: parsed.data.name,
      description: parsed.data.description,
      icon: parsed.data.icon,
      educationLevels: parsed.data.educationLevels as Prisma.InputJsonValue,
      aiGuidance: parsed.data.aiGuidance || null,
      sortOrder: parsed.data.sortOrder,
      isActive: parsed.data.isActive,
    },
  });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.material_type.create',
    resourceType: 'material_type',
    resourceId: materialType.id,
    metadata: { code: materialType.code, name: materialType.name },
  });

  return apiSuccess({ materialType }, 201);
}
