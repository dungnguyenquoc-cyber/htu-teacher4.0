import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const providers = await prisma.aiProvider.findMany({
    include: { models: true },
    orderBy: { code: 'asc' },
  });

  // Never return raw secret values; only report secretConfigured boolean
  const sanitized = providers.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    baseUrl: p.baseUrl,
    secretEnvName: p.secretRef,
    secretConfigured: !!(p.secretRef && process.env[p.secretRef]),
    isActive: p.isActive,
    config: p.config,
    models: p.models,
  }));

  return apiSuccess({
    providers: sanitized,
    activeModelEnv: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  });
}

const patchSchema = z.object({
  action: z.enum(['toggle_provider', 'toggle_model', 'test_connection']),
  id: z.string().uuid(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const { error, user: adminUser } = await requirePlatformAdmin();
  if (error || !adminUser) return error!;

  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.');

  if (parsed.data.action === 'toggle_provider') {
    const updated = await prisma.aiProvider.update({
      where: { id: parsed.data.id },
      data: { isActive: !!parsed.data.isActive },
    });
    await writeAdminAuditLog({
      actorUserId: adminUser.id,
      action: 'admin.ai_provider.toggle',
      resourceType: 'ai_provider',
      resourceId: updated.id,
      metadata: { isActive: updated.isActive },
    });
    return apiSuccess({ provider: { id: updated.id, isActive: updated.isActive } });
  }

  if (parsed.data.action === 'toggle_model') {
    const updated = await prisma.aiModel.update({
      where: { id: parsed.data.id },
      data: { isActive: !!parsed.data.isActive },
    });
    await writeAdminAuditLog({
      actorUserId: adminUser.id,
      action: 'admin.ai_model.toggle',
      resourceType: 'ai_model',
      resourceId: updated.id,
      metadata: { isActive: updated.isActive },
    });
    return apiSuccess({ model: updated });
  }

  // test_connection
  const provider = await prisma.aiProvider.findUnique({ where: { id: parsed.data.id } });
  if (!provider) return apiError(404, 'NOT_FOUND', 'Không tìm thấy nhà cung cấp AI.');

  const key = provider.secretRef ? process.env[provider.secretRef] : undefined;
  if (!key) {
    return apiSuccess({
      ok: false,
      message: `Chưa cấu hình biến môi trường ${provider.secretRef || 'API_KEY'}.`,
    });
  }

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}?key=${encodeURIComponent(key)}`
    );
    return apiSuccess({
      ok: res.ok,
      message: res.ok
        ? `Kết nối thành công tới ${provider.name} (${model}).`
        : `Nhà cung cấp trả về HTTP ${res.status}. Vui lòng kiểm tra lại API Key.`,
    });
  } catch {
    return apiSuccess({ ok: false, message: 'Lỗi kết nối mạng tới nhà cung cấp AI.' });
  }
}
