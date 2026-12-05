import Link from 'next/link';
import { redirect } from 'next/navigation';
import { actorFromSession } from '@/lib/api';
import { listFormulas } from '@/lib/formulas/service';
import { createFormulaAction } from './actions';

/** Formula list plus a form to create a new one. Responsive: stacked cards on phones. */
export const dynamic = 'force-dynamic';

/** Input styling shared by the form fields. */
const FIELD = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base dark:border-slate-700 dark:bg-slate-900';

export default async function FormulasPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const actor = await actorFromSession();
  if (!actor) redirect('/');
  const { error } = await searchParams;
  const rows = await listFormulas(actor);

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-4 md:p-8">
      <h1 className="text-2xl font-semibold">Formulas</h1>

      <form action={createFormulaAction} className="grid gap-3 rounded-md border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-medium">New formula</h2>
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input name="name" required maxLength={120} placeholder="JMAK fraction" className={FIELD} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Formula
          <input
            name="expression"
            required
            maxLength={2000}
            dir="ltr"
            placeholder="1 - exp(-(pi/3) * I * G^3 * t^4)"
            className={`${FIELD} font-mono`}
          />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="min-h-11 rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500 md:justify-self-start">
          Create formula
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="text-slate-600 dark:text-slate-300">No formulas yet. Create your first one above.</p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/formulas/${r.id}`} className="block rounded-md border border-slate-200 p-4 hover:border-indigo-400 dark:border-slate-800">
                <span className="font-medium">{r.name}</span>
                <span className="ms-2 text-xs text-slate-500">v{r.version} · {r.updatedAt.toISOString().slice(0, 10)}</span>
                <code dir="ltr" className="mt-1 block truncate font-mono text-sm text-slate-600 dark:text-slate-300">{r.expression}</code>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
