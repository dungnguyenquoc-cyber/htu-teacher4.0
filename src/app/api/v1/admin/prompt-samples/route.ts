import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const prompts = await prisma.promptSample.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return apiSuccess({ prompts });
}

const createSchema = z.object({
  title: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(100),
  shortDesc: z.string().max(1000).optional(),
  promptContent: z.string().trim().min(5),
  exampleOutput: z.string().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const body = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu prompt không hợp lệ.');
  }

  const prompt = await prisma.promptSample.create({ data: parsed.data });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.prompt_sample.create',
    resourceType: 'prompt_sample',
    resourceId: prompt.id,
    metadata: { title: prompt.title },
  });

  return apiSuccess({ prompt }, 201);
}
