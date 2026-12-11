import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5MB

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const policies = await prisma.policyDocument.findMany({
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
      status: true,
      createdAt: true,
    },
  });
  return apiSuccess({ policies });
}

export async function POST(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const contentType = req.headers.get('content-type') || '';
  let code = '';
  let docNumber = '';
  let title = '';
  let issuer = '';
  let issuedDate = '';
  let workGroups: string[] = [];
  let badgeColor = 'blue';
  let summary = '';
  let summaryJson: unknown = null;
  let downloadUrl = '';
  let fileBuffer: Uint8Array<ArrayBuffer> | null = null;

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    code = String(formData.get('code') || '').trim();
    docNumber = String(formData.get('docNumber') || '').trim();
    title = String(formData.get('title') || '').trim();
    issuer = String(formData.get('issuer') || '').trim();
    issuedDate = String(formData.get('issuedDate') || '').trim();
    badgeColor = String(formData.get('badgeColor') || 'blue').trim();
    summary = String(formData.get('summary') || '').trim();
    downloadUrl = String(formData.get('downloadUrl') || '').trim();

    const wgRaw = String(formData.get('workGroups') || '[]');
    try {
      const parsedWg = JSON.parse(wgRaw);
      if (Array.isArray(parsedWg)) workGroups = parsedWg.map(String);
    } catch {}

    const sjRaw = String(formData.get('summaryJson') || '');
    if (sjRaw) {
      try {
        summaryJson = JSON.parse(sjRaw);
      } catch {
        return apiError(400, 'INVALID_JSON', 'Dữ liệu summary_json không hợp lệ.');
      }
    }

    const file = formData.get('file');
    if (file && file instanceof File && file.size > 0) {
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        return apiError(400, 'INVALID_FILE_TYPE', 'Chỉ chấp nhận tệp định dạng .pdf.');
      }
      if (file.size > MAX_PDF_BYTES) {
        return apiError(400, 'FILE_TOO_LARGE', 'Dung lượng tệp PDF tối đa là 5MB.');
      }
      fileBuffer = new Uint8Array(await file.arrayBuffer());
    }
  } else {
    const body = await req.json().catch(() => ({}));
    code = String(body.code || '').trim();
    docNumber = String(body.docNumber || '').trim();
    title = String(body.title || '').trim();
    issuer = String(body.issuer || '').trim();
    issuedDate = String(body.issuedDate || '').trim();
    workGroups = Array.isArray(body.workGroups) ? body.workGroups.map(String) : [];
    badgeColor = String(body.badgeColor || 'blue').trim();
    summary = String(body.summary || '').trim();
    summaryJson = body.summaryJson ?? null;
    downloadUrl = String(body.downloadUrl || '').trim();
  }

  if (!code || !docNumber || !title || !issuer) {
    return apiError(400, 'VALIDATION_ERROR', 'Vui lòng nhập đầy đủ mã, số hiệu, tên văn bản và cơ quan ban hành.');
  }

  const created = await prisma.policyDocument.create({
    data: {
      code,
      docNumber,
      title,
      issuer,
      issuedDate: issuedDate || null,
      workGroups: workGroups as Prisma.InputJsonValue,
      badgeColor,
      summary: summary || title,
      summaryJson: (summaryJson ?? undefined) as Prisma.InputJsonValue | undefined,
      downloadUrl: downloadUrl || '/policies/pending',
      fileData: fileBuffer,
      status: 'published',
    },
  });

  if (fileBuffer) {
    await prisma.policyDocument.update({
      where: { id: created.id },
      data: { downloadUrl: `/api/v1/policies/${created.id}/download` },
    });
    created.downloadUrl = `/api/v1/policies/${created.id}/download`;
  }

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.policy.create',
    resourceType: 'policy_document',
    resourceId: created.id,
    metadata: { code: created.code, docNumber: created.docNumber },
  });

  return apiSuccess({
    policy: {
      id: created.id,
      code: created.code,
      docNumber: created.docNumber,
      title: created.title,
      issuer: created.issuer,
      issuedDate: created.issuedDate,
      workGroups: created.workGroups,
      badgeColor: created.badgeColor,
      summary: created.summary,
      summaryJson: created.summaryJson,
      downloadUrl: created.downloadUrl,
    },
  }, 201);
}
