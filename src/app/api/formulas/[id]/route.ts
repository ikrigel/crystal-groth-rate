/**
 * `/api/formulas/[id]`: read (GET), save (PATCH) and delete (DELETE) one formula.
 * A formula the caller may not see returns 404, the same as a missing one.
 */
import { NextResponse } from 'next/server';
import { actorFromSession, errorResponse, unauthorized } from '@/lib/api';
import { deleteFormula, getFormula, updateFormula } from '@/lib/formulas/service';
import { formulaInputSchema } from '@/lib/formulas/validators';

/** Route context: Next.js 16 passes route params as a Promise. */
type Ctx = { params: Promise<{ id: string }> };

/** Returns one formula if visible to the caller. */
export async function GET(_req: Request, { params }: Ctx) {
  const actor = await actorFromSession();
  if (!actor) return unauthorized();
  const { id } = await params;
  const formula = await getFormula(actor, id);
  if (!formula) return NextResponse.json({ error: 'Formula not found' }, { status: 404 });
  return NextResponse.json({ formula });
}

/** Saves a full replacement of the formula (validated like create). */
export async function PATCH(request: Request, { params }: Ctx) {
  const actor = await actorFromSession();
  if (!actor) return unauthorized();
  const { id } = await params;

  const parsed = formulaInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid formula', issues: parsed.error.flatten() }, { status: 400 });
  }
  try {
    return NextResponse.json({ formula: await updateFormula(actor, id, parsed.data) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Deletes the formula. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const actor = await actorFromSession();
  if (!actor) return unauthorized();
  const { id } = await params;
  try {
    await deleteFormula(actor, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return errorResponse(err);
  }
}
