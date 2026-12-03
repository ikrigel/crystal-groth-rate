import { APP_NAME, APP_VERSION } from '@/lib/version';

/**
 * Landing page. Authentication (Google sign-in) is added in milestone 2;
 * until then this page only shows the product summary and version.
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <h1 className="text-3xl font-semibold">{APP_NAME}</h1>
      <p className="text-slate-600 dark:text-slate-300">
        Build crystal-growth formulas, write multi-step scripts, run visual
        nucleation and grain-growth simulations, and share your work with other
        researchers.
      </p>
      <p className="text-sm text-slate-500">Version {APP_VERSION}</p>
    </main>
  );
}
