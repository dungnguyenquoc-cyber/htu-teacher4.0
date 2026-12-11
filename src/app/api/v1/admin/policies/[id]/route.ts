import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

const MAX_PDF_BYTES = 5 * 1024 * 1024;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const { id } = await context.params;
  const existing = await prisma.policyDocument.findUnique({ where: { id } });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy văn bản chính sách.');

  const contentType = req.headers.get('content-type') || '';
  const dataToUpdate: Record<string, unknown> = {};

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    if (formData.has('code')) dataToUpdate.code = String(formData.get('code') || '').trim();
    if (formData.has('docNumber')) dataToUpdate.docNumber = String(formData.get('docNumber') || '').trim();
    if (formData.has('title')) dataToUpdate.title = String(formData.get('title') || '').trim();
    if (formData.has('issuer')) dataToUpdate.issuer = String(formData.get('issuer') || '').trim();
    if (formData.has('issuedDate')) dataToUpdate.issuedDate = String(formData.get('issuedDate') || '').trim() || null;
    if (formData.has('badgeColor')) dataToUpdate.badgeColor = String(formData.get('badgeColor') || 'blue').trim();
    if (formData.has('summary')) dataToUpdate.summary = String(formData.get('summary') || '').trim();
    if (formData.has('workGroups')) {
      try {
        dataToUpdate.workGroups = JSON.parse(String(formData.get('workGroups') || '[]'));
      } catch {}
    }
    if (formData.has('summaryJson')) {
      const raw = String(formData.get('summaryJson') || '');
      if (raw) {
        try {
          dataToUpdate.summaryJson = JSON.parse(raw);
        } catch {
          return apiError(400, 'INVALID_JSON', 'Dữ liệu summary_json không hợp lệ.');
        }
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
      dataToUpdate.fileData = new Uint8Array(await file.arrayBuffer());
      dataToUpdate.downloadUrl = `/api/v1/policies/${id}/download`;
    }
  } else {
    const body = await req.json().catch(() => ({}));
    if (body.code !== undefined) dataToUpdate.code = String(body.code).trim();
    if (body.docNumber !== undefined) dataToUpdate.docNumber = String(body.docNumber).trim();
    if (body.title !== undefined) dataToUpdate.title = String(body.title).trim();
    if (body.issuer !== undefined) dataToUpdate.issuer = String(body.issuer).trim();
    if (body.issuedDate !== undefined) dataToUpdate.issuedDate = String(body.issuedDate).trim() || null;
    if (body.badgeColor !== undefined) dataToUpdate.badgeColor = String(body.badgeColor).trim();
    if (body.summary !== undefined) dataToUpdate.summary = String(body.summary).trim();
    if (body.workGroups !== undefined) dataToUpdate.workGroups = body.workGroups as Prisma.InputJsonValue;
    if (body.summaryJson !== undefined) dataToUpdate.summaryJson = body.summaryJson as Prisma.InputJsonValue;
    if (body.downloadUrl !== undefined) dataToUpdate.downloadUrl = String(body.downloadUrl).trim();
  }

  const updated = await prisma.policyDocument.update({
    where: { id },
    data: dataToUpdate,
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
    },
  });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.policy.update',
    resourceType: 'policy_document',
    resourceId: id,
    metadata: { docNumber: updated.docNumber },
  });

  return apiSuccess({ policy: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const { id } = await context.params;
  const existing = await prisma.policyDocument.findUnique({ where: { id }, select: { id: true, docNumber: true } });
  if (!existing) return apiError(404, 'NOT_FOUND', 'Không tìm thấy văn bản chính sách.');

  await prisma.policyDocument.delete({ where: { id } });

  await writeAdminAuditLog({
    actorUserId: adminUser.id,
    action: 'admin.policy.delete',
    resourceType: 'policy_document',
    resourceId: id,
    metadata: { docNumber: existing.docNumber },
  });

  return apiSuccess({ ok: true });
}
