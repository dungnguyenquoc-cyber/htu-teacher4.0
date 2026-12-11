import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';

export async function GET() {
  const policies = await prisma.policyDocument.findMany({
    where: { status: 'published' },
    orderBy: { createdAt: 'desc' },
  });
  return apiSuccess({ policies });
}
