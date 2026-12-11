import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requirePlatformAdmin, writeAdminAuditLog } from '@/lib/admin-guard';
import { getActiveModel } from '@/lib/ai-gateway';

export async function GET() {
  const { error } = await requirePlatformAdmin();
  if (error) return error;

  const [providers, activeModel] = await Promise.all([
    prisma.aiProvider.findMany({
      include: { models: { orderBy: { code: 'asc' } } },
      orderBy: { code: 'asc' },
    }),
    getActiveModel(),
  ]);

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
    activeModel,
  });
}

const patchSchema = z.object({
  action: z.enum(['toggle_provider', 'toggle_model', 'set_default_model', 'test_connection']),
  id: z.string().uuid(),
  isActive: z.boolean().optional(),
  modelCode: z.string().trim().min(2).max(100).optional(),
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

  if (parsed.data.action === 'set_default_model') {
    const modelCode = parsed.data.modelCode;
    if (!modelCode) return apiError(400, 'VALIDATION_ERROR', 'Vui lòng nhập hoặc chọn tên model.');

    const provider = await prisma.aiProvider.findUnique({
      where: { id: parsed.data.id },
      include: { models: true },
    });
    if (!provider) return apiError(404, 'NOT_FOUND', 'Không tìm thấy nhà cung cấp AI.');

    const existing = provider.models.find((m) => m.code === modelCode);
    if (existing) {
      await prisma.aiModel.update({ where: { id: existing.id }, data: { isActive: true } });
    } else {
      await prisma.aiModel.create({
        data: {
          providerId: provider.id,
          code: modelCode,
          displayName: modelCode,
          capabilities: { chat: true, generate: true },
          isActive: true,
        },
      });
    }

    const oldCfg = (provider.config && typeof provider.config === 'object' ? provider.config : {}) as Record<string, unknown>;
    await prisma.aiProvider.update({
      where: { id: provider.id },
      data: {
        isActive: true,
        config: { ...oldCfg, defaultModel: modelCode } as Prisma.InputJsonValue,
      },
    });

    await writeAdminAuditLog({
      actorUserId: adminUser.id,
      action: 'admin.ai_model.set_default',
      resourceType: 'ai_provider',
      resourceId: provider.id,
      metadata: { defaultModel: modelCode },
    });

    return apiSuccess({ ok: true, modelCode });
  }

  // test_connection: must call generateContent with the exact model that jobs use (or custom modelCode)
  const provider = await prisma.aiProvider.findUnique({ where: { id: parsed.data.id } });
  if (!provider) return apiError(404, 'NOT_FOUND', 'Không tìm thấy nhà cung cấp AI.');

  const key = provider.secretRef ? process.env[provider.secretRef] : undefined;
  if (!key) {
    return apiSuccess({
      ok: false,
      message: `Chưa cấu hình biến môi trường ${provider.secretRef || 'API_KEY'}.`,
    });
  }

  const active = await getActiveModel();
  const testModel = parsed.data.modelCode || active.modelCode;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(testModel)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
        generationConfig: { maxOutputTokens: 10 },
      }),
    });

    if (res.ok) {
      return apiSuccess({
        ok: true,
        message: `Kết nối thành công (generateContent) với model "${testModel}".`,
      });
    }

    const errText = await res.text();
    let detail = errText;
    try {
      const parsedErr = JSON.parse(errText);
      if (parsedErr?.error?.message) detail = String(parsedErr.error.message);
    } catch {}

    return apiSuccess({
      ok: false,
      message: `Lỗi HTTP ${res.status} từ model "${testModel}": ${detail.slice(0, 250)}`,
    });
  } catch {
    return apiSuccess({ ok: false, message: 'Lỗi kết nối mạng tới nhà cung cấp AI.' });
  }
}
