import { AppShell } from '@/components/AppShell';
import { ForbiddenView } from '@/components/ForbiddenView';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ForbiddenPage() {
  const session = await getServerSession();
  return (
    <AppShell initialUser={session?.user || null}>
      <div className="py-8">
        <ForbiddenView />
      </div>
    </AppShell>
  );
}
