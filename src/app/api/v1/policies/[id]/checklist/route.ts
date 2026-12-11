import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const record = await prisma.userPolicyChecklist.findUnique({
    where: { userId_policyId: { userId: user.id, policyId: id } },
  });

  return apiSuccess({
    checkedItems: Array.isArray(record?.checkedItems) ? record.checkedItems : [],
  });
}

const putSchema = z.object({
  checkedItems: z.array(z.string()),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu checklist không hợp lệ.');

  const record = await prisma.userPolicyChecklist.upsert({
    where: { userId_policyId: { userId: user.id, policyId: id } },
    update: { checkedItems: parsed.data.checkedItems as Prisma.InputJsonValue },
    create: {
      userId: user.id,
      policyId: id,
      checkedItems: parsed.data.checkedItems as Prisma.InputJsonValue,
    },
  });

  return apiSuccess({ checkedItems: record.checkedItems });
}
