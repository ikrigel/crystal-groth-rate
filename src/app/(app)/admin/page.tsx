import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { getDb } from '@/db/client';
import { users } from '@/db/schema';
import { can } from '@/lib/rbac';

/**
 * Administration page: lists every user. Only administrators may view it;
 * everyone else sees a denial message. Role changes arrive in milestone 7.
 */
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect('/');

  const actor = { id: session.user.id, role: session.user.role };
  if (!can(actor, 'manage_users')) {
    return <main className="p-8">Access denied: administrators only.</main>;
  }

  const rows = await getDb()
    .select({ email: users.email, name: users.name, role: users.role, createdAt: users.createdAt })
    .from(users);

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Users ({rows.length})</h1>
      <div className="overflow-x-auto"><table className="w-full border-collapse text-start text-sm">
        <thead>
          <tr className="border-b border-slate-300 dark:border-slate-700">
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Role</th>
            <th className="py-2">Joined</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.email} className="border-b border-slate-200 dark:border-slate-800">
              <td className="py-2">{r.name ?? '—'}</td>
              <td className="py-2">{r.email}</td>
              <td className="py-2">{r.role}</td>
              <td className="py-2">{r.createdAt.toISOString().slice(0, 10)}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </main>
  );
}
