/**
 * Top navigation for signed-in pages. Shows inline links from `md` upwards and
 * a collapsible menu below that, so it works on phones with no JavaScript.
 */
import Link from 'next/link';
import { SignOutButton } from '@/components/AuthButtons';
import { APP_NAME } from '@/lib/version';

/** A navigation entry. */
interface NavItem {
  href: string;
  label: string;
}

/**
 * @param props.role the signed-in user's role; admins also see administration
 */
export function AppHeader({ role }: { role: 'admin' | 'researcher' }) {
  const items: NavItem[] = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/formulas', label: 'Formulas' },
    { href: '/simulate', label: 'Simulate' },
    { href: '/fit', label: 'Fit data' },
    ...(role === 'admin' ? [{ href: '/admin', label: 'Administration' }] : []),
  ];
  const linkClass = 'inline-flex min-h-11 items-center rounded-md px-3 hover:bg-slate-100 dark:hover:bg-slate-800';

  return (
    <header className="border-b border-slate-200 dark:border-slate-800">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/dashboard" className="font-semibold">
          {APP_NAME}
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className={linkClass}>
              {i.label}
            </Link>
          ))}
          <SignOutButton label="Sign out" />
        </nav>

        <details className="relative md:hidden">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700">
            Menu
          </summary>
          <nav
            aria-label="Main mobile"
            className="absolute end-0 z-10 mt-2 flex w-56 flex-col gap-1 rounded-md border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            {items.map((i) => (
              <Link key={i.href} href={i.href} className={linkClass}>
                {i.label}
              </Link>
            ))}
            <SignOutButton label="Sign out" />
          </nav>
        </details>
      </div>
    </header>
  );
}
