import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import AdminWorkspace from '@/components/AdminWorkspace';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || !user.roles.includes('platform_admin')) {
    redirect('/');
  }
  return <AdminWorkspace user={user} />;
}
