import { getSessionUser } from '@/lib/auth';
import PolicyWorkspace from '@/components/PolicyWorkspace';

export const dynamic = 'force-dynamic';

export default async function TroLyChinhSachPage() {
  const user = await getSessionUser();
  return <PolicyWorkspace user={user} />;
}
