'use server';

/**
 * Server actions for the formula pages. Each action re-checks the session and
 * permissions through the service layer, so a forged form post gains nothing.
 *
 * Validation failures redirect back with `?error=` rather than throwing, so
 * the user sees the message next to the form.
 */
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { actorFromSession } from '@/lib/api';
import { ForbiddenError, NotFoundError } from '@/lib/formulas/errors';
import { createFormula, deleteFormula, getFormula, updateFormula } from '@/lib/formulas/service';
import { formulaInputSchema, paramsFromExpression } from '@/lib/formulas/validators';

/**
 * Reads the editor's form fields. Parameters arrive as a JSON string from a
 * hidden input; malformed JSON is passed through so validation rejects it.
 */
function readForm(formData: FormData): Record<string, unknown> {
  const raw = formData.get('params');
  let params: unknown = [];
  if (typeof raw === 'string' && raw.length > 0) {
    try {
      params = JSON.parse(raw);
    } catch {
      params = 'invalid';
    }
  }
  return {
    name: String(formData.get('name') ?? ''),
    kind: String(formData.get('kind') ?? 'formula'),
    expression: String(formData.get('expression') ?? ''),
    notes: String(formData.get('notes') ?? ''),
    params,
  };
}

/** Redirect target that shows `message` on the given page. */
function errorUrl(base: string, message: string): string {
  return `${base}?error=${encodeURIComponent(message)}`;
}

/**
 * Creates a formula from the list page. Parameters are inferred from the
 * expression (each starts at 1) and can be edited afterwards.
 */
export async function createFormulaAction(formData: FormData) {
  const actor = await actorFromSession();
  if (!actor) redirect('/');

  const fields = readForm(formData);
  // Scripts declare their own variables at run time, so they start with no parameters.
  const parsed = formulaInputSchema.safeParse({
    ...fields,
    params: fields.kind === 'script' ? [] : paramsFromExpression(String(fields.expression)),
  });
  if (!parsed.success) {
    redirect(errorUrl('/formulas', parsed.error.issues[0]?.message ?? 'Invalid formula'));
  }

  try {
    const row = await createFormula(actor, parsed.data);
    revalidatePath('/formulas');
    redirect(`/formulas/${row.id}`);
  } catch (err) {
    if (err instanceof ForbiddenError) redirect(errorUrl('/formulas', err.message));
    throw err;
  }
}

/** Saves the editor's changes. Redirects back to the editor with `?saved=1`. */
export async function updateFormulaAction(id: string, formData: FormData) {
  const actor = await actorFromSession();
  if (!actor) redirect('/');

  // The kind is fixed at creation, so the saved row's kind overrides whatever the form says.
  const current = await getFormula(actor, id);
  if (!current) redirect('/formulas');
  const parsed = formulaInputSchema.safeParse({ ...readForm(formData), kind: current.kind });
  const page = `/formulas/${id}`;
  if (!parsed.success) redirect(errorUrl(page, parsed.error.issues[0]?.message ?? 'Invalid formula'));

  try {
    await updateFormula(actor, id, parsed.data);
  } catch (err) {
    if (err instanceof NotFoundError) redirect('/formulas');
    if (err instanceof ForbiddenError) redirect(errorUrl(page, err.message));
    throw err;
  }
  revalidatePath(page);
  revalidatePath('/formulas');
  redirect(`${page}?saved=1`);
}

/** Deletes a formula and returns to the list. */
export async function deleteFormulaAction(id: string) {
  const actor = await actorFromSession();
  if (!actor) redirect('/');

  try {
    await deleteFormula(actor, id);
  } catch (err) {
    if (err instanceof NotFoundError) redirect('/formulas');
    if (err instanceof ForbiddenError) redirect(errorUrl(`/formulas/${id}`, err.message));
    throw err;
  }
  revalidatePath('/formulas');
  redirect('/formulas');
}
