import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { AppHeader } from '@/components/AppHeader';
import { APP_NAME, APP_VERSION } from '@/lib/version';

/** Signed-in area: every page below this layout needs a session. */
export const dynamic = 'force-dynamic';

/**
 * Shared shell for signed-in pages: redirects visitors without a session,
 * then renders the header, the page, and a footer with the app version.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect('/');

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader role={session.user.role} />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-slate-200 px-4 py-3 text-center text-xs text-slate-500 dark:border-slate-800">
        {APP_NAME} · v{APP_VERSION}
      </footer>
    </div>
  );
}
