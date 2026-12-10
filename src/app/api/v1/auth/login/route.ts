import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(400, 'VALIDATION_ERROR', 'Email hoặc mật khẩu không hợp lệ.');
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        profile: true,
        userRoles: { include: { role: true } },
      },
    });

    if (!user || !user.passwordHash || user.deletedAt) {
      return apiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.');
    }

    if (user.status === 'locked') {
      return apiError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa.');
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      await prisma.auditLog.create({
        data: {
          actorUserId: user.id,
          action: 'auth.login_failed',
          resourceType: 'user',
          resourceId: user.id,
          scopeType: 'platform',
        },
      });
      return apiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.');
    }

    const roles = user.userRoles.map((ur) => ur.role.code);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          actorUserId: user.id,
          action: 'auth.login',
          resourceType: 'user',
          resourceId: user.id,
          scopeType: 'platform',
        },
      }),
    ]);

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      roles: roles.length > 0 ? roles : ['teacher'],
    });

    const response = apiSuccess({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.profile?.fullName ?? user.email.split('@')[0],
        roles: roles.length > 0 ? roles : ['teacher'],
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error('Login error:', err);
    return apiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi hệ thống khi đăng nhập.');
  }
}
