import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const httpUrl = z.string().trim().url('URL không hợp lệ').refine(
  (val) => val.startsWith('http://') || val.startsWith('https://'),
  'URL phải bắt đầu bằng http:// hoặc https://'
);

const createSchema = z.object({
  name: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(100),
  description: z.string().trim().min(2),
  url: httpUrl,
  logoUrl: httpUrl.optional().or(z.literal('')).nullable(),
  badgeColor: z.string().default('blue'),
  educationLevels: z.array(z.string()).default([]),
  materialTypeIds: z.array(z.string()).default([]),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const tools = await prisma.contentTool.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return apiSuccess({ tools });
}

export async function POST(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const body = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu công cụ không hợp lệ.');
  }

  const tool = await prisma.contentTool.create({
    data: {
      name: parsed.data.name,
      category: parsed.data.category,
      description: parsed.data.description,
      url: parsed.data.url,
      logoUrl: parsed.data.logoUrl || null,
      badgeColor: parsed.data.badgeColor,
      educationLevels: parsed.data.educationLevels as Prisma.InputJsonValue,
      materialTypeIds: parsed.data.materialTypeIds as Prisma.InputJsonValue,
      sortOrder: parsed.data.sortOrder,
      isActive: parsed.data.isActive,
    },
  });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.content_tool.create',
    resourceType: 'content_tool',
    resourceId: tool.id,
    metadata: { name: tool.name },
  });

  return apiSuccess({ tool }, 201);
}
