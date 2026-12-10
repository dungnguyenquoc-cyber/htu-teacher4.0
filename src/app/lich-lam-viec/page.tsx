import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import ScheduleWorkspace from '@/components/ScheduleWorkspace';

export const dynamic = 'force-dynamic';

export default async function LichLamViecPage() {
  const user = await getSessionUser();
  if (!user) redirect('/');
  return <ScheduleWorkspace user={user} />;
}
