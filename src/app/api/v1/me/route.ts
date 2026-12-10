import { apiError, apiSuccess } from '@/lib/api-response';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError(401, 'UNAUTHORIZED', 'Chưa đăng nhập.');
  }
  return apiSuccess({ user });
}
