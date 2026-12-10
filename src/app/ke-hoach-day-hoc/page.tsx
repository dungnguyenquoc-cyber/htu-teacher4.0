import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import PlansWorkspace from '@/components/PlansWorkspace';

export const dynamic = 'force-dynamic';

export default async function KeHoachDayHocPage() {
  const user = await getSessionUser();
  if (!user) redirect('/');
  return <PlansWorkspace user={user} />;
}
