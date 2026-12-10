import HomeClient from '@/components/HomeClient';
import { getSessionUser } from '@/lib/auth';
import { MODULES_CONFIG } from '@/lib/modules';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getSessionUser();
  return <HomeClient initialUser={user} modules={MODULES_CONFIG} />;
}
