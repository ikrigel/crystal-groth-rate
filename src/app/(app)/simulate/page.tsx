import { SimPanel } from '@/components/simulation/SimPanel';

/**
 * Grain-growth simulation page. Nucleation and growth run in the browser, so
 * the server only renders the shell. Signed-in users only (see the app layout).
 */
export default function SimulatePage() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Grain growth simulation</h1>
        <p className="text-slate-600 dark:text-slate-300">
          Nuclei appear at random in untransformed material; each grows at speed G until it meets its neighbours.
          Fast growth with little nucleation gives coarse grains; slow growth with much nucleation gives fine ones.
        </p>
      </header>
      <SimPanel />
    </main>
  );
}
