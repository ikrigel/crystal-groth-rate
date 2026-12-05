import { FitPanel } from '@/components/fit/FitPanel';

/**
 * Empirical fitting page: enter measured data, fit candidate forms, check the
 * result, and save the chosen fit as a formula. Signed-in users only.
 */
export const dynamic = 'force-dynamic';

export default async function FitPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Fit a formula to measured data</h1>
        <p className="text-slate-600 dark:text-slate-300">
          Paste your results, one point per line as “x, y”. The app fits the candidate forms, ranks them by R², and checks the result.
          Save the chosen fit as a formula, with your data and source in its notes.
        </p>
      </header>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <FitPanel />
    </main>
  );
}
