import { redirect } from 'next/navigation';
import { ForbiddenView } from '@/components/ForbiddenView';
import { UsersTable } from '@/components/UsersTable';
import { backendFetch, getServerSession } from '@/lib/auth';
import type { TenantUser } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  if (session.user.role !== 'admin') {
    return (
      <div className="py-8">
        <ForbiddenView />
      </div>
    );
  }

  const res = await backendFetch<{ users: TenantUser[] }>(
    '/users',
    {},
    session.accessToken
  );

  if (res.status === 403) {
    return (
      <div className="py-8">
        <ForbiddenView />
      </div>
    );
  }

  return (
    <UsersTable
      initialUsers={res.data?.users || []}
      currentUserId={session.user.id}
      companyName={session.user.companyName}
    />
  );
}
