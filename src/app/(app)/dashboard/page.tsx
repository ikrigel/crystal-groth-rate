import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { SignOutButton } from '@/components/AuthButtons';
import { GuideChecklist } from '@/components/tour/GuideChecklist';
import { WhatsNewCard } from '@/components/tour/WhatsNewCard';
import { actorFromSession } from '@/lib/api';
import { loadTour } from '@/lib/tour/service';
import { APP_VERSION } from '@/lib/version';

/**
 * Signed-in home page: account summary, the "what's new" card after an
 * upgrade, and the getting-started checklist.
 */
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect('/');
  const actor = await actorFromSession();
  if (!actor) redirect('/');
  const view = await loadTour(actor, APP_VERSION);

  const { name, email, role } = session.user;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <SignOutButton label="Sign out" />
      </header>
      <section className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
        <p>Signed in as <strong>{name ?? email}</strong></p>
        <p className="text-sm text-slate-500">Role: {role}</p>
      </section>
      {view.whatsNew && <WhatsNewCard version={APP_VERSION} items={view.whatsNew} />}
      <GuideChecklist view={view} />
      {role === 'admin' && (
        <a href="/admin" className="text-indigo-600 underline">Open administration</a>
      )}
      <p className="text-sm text-slate-500">Version {APP_VERSION}</p>
    </main>
  );
}
