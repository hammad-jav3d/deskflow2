'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiProxyFetch, useUpdateUserRole } from '@/lib/hooks';
import type { Role, TenantUser } from '@/lib/types';

export function UsersTable({
  initialUsers,
  currentUserId,
  companyName,
}: {
  initialUsers: TenantUser[];
  currentUserId: string;
  companyName: string;
}) {
  const { data } = useQuery<{ users: TenantUser[] }>({
    queryKey: ['users'],
    queryFn: () => apiProxyFetch<{ users: TenantUser[] }>('/users'),
    initialData: { users: initialUsers },
  });

  const updateRoleMutation = useUpdateUserRole();
  const [inlineError, setInlineError] = useState('');

  async function handleRoleChange(userId: string, nextRole: Role) {
    setInlineError('');
    try {
      await updateRoleMutation.mutateAsync({ userId, role: nextRole });
    } catch (err) {
      setInlineError(
        err instanceof Error ? err.message : 'Unable to update user role.'
      );
    }
  }

  const users = data?.users || initialUsers;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
          Admin Console &middot; {companyName}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
          Team &amp; Role Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Manage roles for users in your tenant. Only administrators can access this page.
        </p>
      </div>

      {inlineError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
        >
          {inlineError}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3.5">Name</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Joined</th>
                <th className="px-6 py-3.5">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                    {u.name}
                    {u.id === currentUserId && (
                      <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        You
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {u.email}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      aria-label={`Role for ${u.name}`}
                      value={u.role}
                      disabled={updateRoleMutation.isPending}
                      onChange={(e) =>
                        handleRoleChange(u.id, e.target.value as Role)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="admin">admin</option>
                      <option value="agent">agent</option>
                      <option value="customer">customer</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
