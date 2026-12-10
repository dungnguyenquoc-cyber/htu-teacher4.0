import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import ContentWorkspace from '@/components/ContentWorkspace';

export const dynamic = 'force-dynamic';

export default async function SoanThaoNoiDungPage() {
  const user = await getSessionUser();
  if (!user) redirect('/');
  return <ContentWorkspace user={user} />;
}
