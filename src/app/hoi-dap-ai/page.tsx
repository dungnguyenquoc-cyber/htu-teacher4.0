import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import ChatWorkspace from '@/components/ChatWorkspace';

export const dynamic = 'force-dynamic';

export default async function HoiDapAiPage() {
  const user = await getSessionUser();
  if (!user) redirect('/');
  return <ChatWorkspace user={user} />;
}
