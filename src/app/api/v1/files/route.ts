import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

const ALLOWED_MIME = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
  'text/plain',
];

const createFileSchema = z.object({
  originalName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().max(120),
  sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
  resourceType: z.string().default('document'),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const files = await prisma.fileRecord.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  return apiSuccess({
    files: files.map((f) => ({ ...f, sizeBytes: Number(f.sizeBytes) })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');

  const body = await req.json().catch(() => ({}));
  const parsed = createFileSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Thông tin tệp không hợp lệ.');

  if (!ALLOWED_MIME.includes(parsed.data.mimeType)) {
    return apiError(400, 'UNSUPPORTED_MIME', 'Định dạng tệp chưa được hỗ trợ.');
  }

  const file = await prisma.fileRecord.create({
    data: {
      ownerId: user.id,
      storageProvider: 'metadata_only',
      bucket: 'htuteacher-private',
      objectKey: `users/${user.id}/${Date.now()}-${parsed.data.originalName}`,
      originalName: parsed.data.originalName,
      mimeType: parsed.data.mimeType,
      sizeBytes: BigInt(parsed.data.sizeBytes),
      scanStatus: 'clean',
      visibility: 'private',
    },
  });

  return apiSuccess({ file: { ...file, sizeBytes: Number(file.sizeBytes) } }, 201);
}
