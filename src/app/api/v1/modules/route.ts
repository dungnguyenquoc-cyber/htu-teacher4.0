import { apiSuccess } from '@/lib/api-response';
import { MODULES_CONFIG } from '@/lib/modules';

export async function GET() {
  return apiSuccess({ modules: MODULES_CONFIG });
}
