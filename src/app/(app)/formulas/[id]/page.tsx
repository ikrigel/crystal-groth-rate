import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { actorFromSession } from '@/lib/api';
import { can } from '@/lib/rbac';
import { getFormula } from '@/lib/formulas/service';
import { FormulaEditor } from '@/components/FormulaEditor';
import { ScriptEditor } from '@/components/ScriptEditor';
import { deleteFormulaAction, updateFormulaAction } from '../actions';

/** Single formula or script page: the editor for owners and administrators, read-only otherwise. */
export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
};

export default async function FormulaPage({ params, searchParams }: Props) {
  const actor = await actorFromSession();
  if (!actor) redirect('/');

  const { id } = await params;
  const { saved, error } = await searchParams;
  const row = await getFormula(actor, id);
  if (!row) notFound();

  const canEdit = can(actor, 'edit_formula', { ownerId: row.ownerId });
  const initial = { name: row.name, expression: row.expression, notes: row.notes, params: row.params };

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link href="/formulas" className="inline-flex min-h-11 items-center text-indigo-600 underline">
          ← All formulas
        </Link>
        <span className="text-slate-500">Version {row.version}</span>
      </div>

      {saved && <p role="status" className="text-sm text-emerald-700">Saved.</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {!canEdit && <p className="text-sm text-slate-500">You can view this formula but not change it.</p>}

      {row.kind === 'script' ? (
        <ScriptEditor initial={initial} readOnly={!canEdit} action={canEdit ? updateFormulaAction.bind(null, id) : undefined} />
      ) : (
        <FormulaEditor initial={initial} readOnly={!canEdit} action={canEdit ? updateFormulaAction.bind(null, id) : undefined} />
      )}

      {canEdit && (
        <form action={deleteFormulaAction.bind(null, id)}>
          <button type="submit" className="min-h-11 rounded-md border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950">
            Delete
          </button>
        </form>
      )}
    </main>
  );
}
