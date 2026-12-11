import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/api-response';

export async function GET() {
  const policies = await prisma.policyDocument.findMany({
    where: { status: 'published' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      code: true,
      docNumber: true,
      title: true,
      issuer: true,
      issuedDate: true,
      workGroups: true,
      badgeColor: true,
      summary: true,
      summaryJson: true,
      downloadUrl: true,
      createdAt: true,
    },
  });
  return apiSuccess({ policies });
}
