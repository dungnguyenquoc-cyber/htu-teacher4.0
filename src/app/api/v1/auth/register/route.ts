import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from '@/lib/auth';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(150),
  email: z.string().trim().email('Email không hợp lệ').max(191),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự').max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.', parsed.error.flatten());
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return apiError(409, 'EMAIL_EXISTS', 'Email này đã được đăng ký.');
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const teacherRole = await prisma.role.findUnique({ where: { code: 'teacher' } });

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          status: 'active',
          profile: {
            create: {
              fullName: parsed.data.fullName,
              timezone: 'Asia/Ho_Chi_Minh',
              preferredLanguage: 'vi',
            },
          },
          ...(teacherRole
            ? {
                userRoles: {
                  create: {
                    roleId: teacherRole.id,
                    scopeType: 'platform',
                  },
                },
              }
            : {}),
        },
        include: { profile: true },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: created.id,
          action: 'auth.register',
          resourceType: 'user',
          resourceId: created.id,
          scopeType: 'platform',
        },
      });

      return created;
    });

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      roles: ['teacher'],
    });

    const response = apiSuccess(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.profile?.fullName ?? parsed.data.fullName,
          roles: ['teacher'],
        },
      },
      201
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error('Register error:', err);
    return apiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi hệ thống khi đăng ký.');
  }
}
