import { prisma } from './prisma';

export class AiGatewayError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

export interface AiGenerateRequest {
  userId: string;
  moduleCode: string;
  taskType: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface AiGenerateResult {
  text: string;
  modelCode: string;
  inputTokens: number;
  outputTokens: number;
  jobId: string;
}

async function getOrResetDailyQuota(userId: string) {
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setUTCHours(24, 0, 0, 0);

  let quota = await prisma.usageQuota.findFirst({
    where: { scopeType: 'user', scopeId: userId, period: 'daily' },
  });

  if (!quota) {
    quota = await prisma.usageQuota.create({
      data: {
        scopeType: 'user',
        scopeId: userId,
        period: 'daily',
        limitRequests: 10,
        limitTokens: 150000,
        limitCost: 5,
        usedRequests: 0,
        usedTokens: 0,
        usedCost: 0,
        resetAt: nextMidnight,
      },
    });
  } else if (quota.resetAt <= now) {
    quota = await prisma.usageQuota.update({
      where: { id: quota.id },
      data: {
        usedRequests: 0,
        usedTokens: 0,
        usedCost: 0,
        resetAt: nextMidnight,
      },
    });
  }

  return quota;
}

export interface ActiveModelInfo {
  modelCode: string;
  modelId: string | null;
  providerId: string | null;
  source: 'module' | 'db' | 'env';
}

export async function getActiveModel(moduleKey?: string): Promise<ActiveModelInfo> {
  const activeProviders = await prisma.aiProvider.findMany({
    where: { isActive: true },
    include: { models: { where: { isActive: true }, orderBy: { code: 'asc' } } },
  });

  // 1. Check module-specific model override in provider.config.moduleModels[moduleKey]
  if (moduleKey) {
    for (const p of activeProviders) {
      const cfg = (p.config && typeof p.config === 'object' ? p.config : {}) as Record<string, unknown>;
      const moduleModels = (cfg.moduleModels && typeof cfg.moduleModels === 'object' ? cfg.moduleModels : {}) as Record<string, string>;
      const mappedCode = moduleModels[moduleKey];
      if (mappedCode) {
        const matched = p.models.find((m) => m.code === mappedCode);
        return {
          modelCode: mappedCode,
          modelId: matched?.id ?? null,
          providerId: p.id,
          source: 'module',
        };
      }
    }
  }

  // 2. Check active defaultModel in DB or first active AiModel in DB
  for (const p of activeProviders) {
    const cfg = (p.config && typeof p.config === 'object' ? p.config : {}) as Record<string, unknown>;
    const defaultCode = typeof cfg.defaultModel === 'string' ? cfg.defaultModel : '';
    const defaultMatch = defaultCode ? p.models.find((m) => m.code === defaultCode) : undefined;
    if (defaultMatch) {
      return {
        modelCode: defaultMatch.code,
        modelId: defaultMatch.id,
        providerId: p.id,
        source: 'db',
      };
    }
    if (p.models.length > 0) {
      return {
        modelCode: p.models[0].code,
        modelId: p.models[0].id,
        providerId: p.id,
        source: 'db',
      };
    }
  }

  // 3. Fallback to ENV
  return {
    modelCode: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    modelId: null,
    providerId: activeProviders[0]?.id ?? null,
    source: 'env',
  };
}

export async function generateWithAiGateway(req: AiGenerateRequest): Promise<AiGenerateResult> {
  const quota = await getOrResetDailyQuota(req.userId);

  const dailyLimit = Math.min(quota.limitRequests, 10);
  if (quota.usedRequests >= dailyLimit || quota.usedTokens >= quota.limitTokens) {
    throw new AiGatewayError(
      429,
      'QUOTA_EXCEEDED',
      'Bạn đã sử dụng hết hạn mức AI trong ngày. Vui lòng thử lại sau khi hạn mức được đặt lại.'
    );
  }

  const activeModel = await getActiveModel(req.moduleCode);
  const modelCode = activeModel.modelCode;

  const job = await prisma.aiJob.create({
    data: {
      userId: req.userId,
      providerId: activeModel.providerId,
      modelId: activeModel.modelId,
      moduleCode: req.moduleCode,
      taskType: req.taskType,
      status: 'running',
      startedAt: new Date(),
    },
  });

  const geminiKey = process.env.GEMINI_API_KEY;

  if (!geminiKey) {
    await prisma.aiJob.update({
      where: { id: job.id },
      data: {
        status: 'failed',
        errorCode: 'PROVIDER_NOT_CONFIGURED',
        errorMessage: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.',
        finishedAt: new Date(),
      },
    });
    throw new AiGatewayError(
      503,
      'PROVIDER_NOT_CONFIGURED',
      'Hệ thống AI chưa được cấu hình khóa API (GEMINI_API_KEY). Dữ liệu bạn nhập đã được giữ nguyên.'
    );
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelCode)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: req.systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: req.userPrompt }],
          },
        ],
        generationConfig: {
          temperature: req.temperature ?? 0.7,
          ...(req.maxOutputTokens ? { maxOutputTokens: req.maxOutputTokens } : {}),
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      let cleanMsg = errText;
      try {
        const parsedErr = JSON.parse(errText);
        if (parsedErr?.error?.message) cleanMsg = String(parsedErr.error.message);
      } catch {}

      await prisma.aiJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorCode: `PROVIDER_HTTP_${response.status}`,
          errorMessage: cleanMsg.slice(0, 1000),
          finishedAt: new Date(),
        },
      });
      throw new AiGatewayError(
        502,
        'AI_PROVIDER_ERROR',
        `Lỗi từ nhà cung cấp AI (${modelCode}): ${cleanMsg.slice(0, 200)}`
      );
    }

    const data = await response.json();
    const text: string =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('')?.trim() ?? '';

    const inputTokens: number = data?.usageMetadata?.promptTokenCount ?? 0;
    const outputTokens: number = data?.usageMetadata?.candidatesTokenCount ?? 0;

    if (!text) {
      await prisma.aiJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorCode: 'EMPTY_RESPONSE',
          errorMessage: 'AI trả về nội dung rỗng.',
          finishedAt: new Date(),
        },
      });
      throw new AiGatewayError(502, 'AI_EMPTY_RESPONSE', 'AI không trả về nội dung. Vui lòng thử lại.');
    }

    await prisma.$transaction([
      prisma.aiJob.update({
        where: { id: job.id },
        data: {
          status: 'succeeded',
          inputTokens,
          outputTokens,
          finishedAt: new Date(),
        },
      }),
      prisma.usageQuota.update({
        where: { id: quota.id },
        data: {
          usedRequests: { increment: 1 },
          usedTokens: { increment: inputTokens + outputTokens },
        },
      }),
    ]);

    return {
      text,
      modelCode,
      inputTokens,
      outputTokens,
      jobId: job.id,
    };
  } catch (err) {
    if (err instanceof AiGatewayError) throw err;
    await prisma.aiJob.update({
      where: { id: job.id },
      data: {
        status: 'failed',
        errorCode: 'NETWORK_ERROR',
        errorMessage: err instanceof Error ? err.message : 'Unknown error',
        finishedAt: new Date(),
      },
    });
    throw new AiGatewayError(
      502,
      'AI_NETWORK_ERROR',
      'Lỗi kết nối tới nhà cung cấp AI. Dữ liệu bạn nhập vẫn được giữ nguyên.'
    );
  }
}
