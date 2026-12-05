import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { SignOutButton } from '@/components/AuthButtons';
import { APP_VERSION } from '@/lib/version';

/** Signed-in home page. Shows the account and role; formula tools arrive in milestone 4. */
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect('/');

  const { name, email, role } = session.user;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <SignOutButton label="Sign out" />
      </header>
      <section className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
        <p>Signed in as <strong>{name ?? email}</strong></p>
        <p className="text-sm text-slate-500">Role: {role}</p>
      </section>
      {role === 'admin' && (
        <a href="/admin" className="text-indigo-600 underline">Open administration</a>
      )}
      <p className="text-sm text-slate-500">Version {APP_VERSION}</p>
    </main>
  );
}
