import { getSessionUser } from '@/lib/auth';
import PromptGuideWorkspace from '@/components/PromptGuideWorkspace';

export const dynamic = 'force-dynamic';

export default async function KyThuatPromptPage() {
  const user = await getSessionUser();
  return <PromptGuideWorkspace user={user} />;
}
