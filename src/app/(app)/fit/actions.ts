'use server';

/**
 * Server action that saves a fitted formula. It goes through the same
 * validation and permission checks as any formula, so a forged post gains nothing.
 */
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { actorFromSession } from '@/lib/api';
import { ForbiddenError } from '@/lib/formulas/errors';
import { createFormula } from '@/lib/formulas/service';
import { formulaInputSchema } from '@/lib/formulas/validators';

/**
 * Saves the fit shown on the page as a new formula owned by the signed-in user.
 * On validation failure, redirects back with `?error=`.
 *
 * @param formData name, expression, notes, and params (JSON) from the results panel
 */
export async function saveFitAction(formData: FormData) {
  const actor = await actorFromSession();
  if (!actor) redirect('/');

  let params: unknown = [];
  try {
    params = JSON.parse(String(formData.get('params') ?? '[]'));
  } catch {
    params = 'invalid';
  }
  const parsed = formulaInputSchema.safeParse({
    name: String(formData.get('name') ?? ''),
    kind: 'formula',
    expression: String(formData.get('expression') ?? ''),
    notes: String(formData.get('notes') ?? ''),
    params,
  });
  if (!parsed.success) {
    redirect(`/fit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'Invalid fit')}`);
  }

  try {
    const row = await createFormula(actor, parsed.data);
    revalidatePath('/formulas');
    redirect(`/formulas/${row.id}`);
  } catch (err) {
    if (err instanceof ForbiddenError) redirect(`/fit?error=${encodeURIComponent(err.message)}`);
    throw err;
  }
}
