/**
 * `/api/formulas`: list the caller's visible formulas (GET) and create one (POST).
 * Bodies are validated with `formulaInputSchema`; a bad body returns 400 with
 * the field errors.
 */
import { NextResponse } from 'next/server';
import { actorFromSession, errorResponse, unauthorized } from '@/lib/api';
import { createFormula, listFormulas } from '@/lib/formulas/service';
import { formulaInputSchema } from '@/lib/formulas/validators';

/** Lists formulas visible to the signed-in user. */
export async function GET() {
  const actor = await actorFromSession();
  if (!actor) return unauthorized();
  try {
    return NextResponse.json({ formulas: await listFormulas(actor) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Creates a formula owned by the signed-in user. */
export async function POST(request: Request) {
  const actor = await actorFromSession();
  if (!actor) return unauthorized();

  const body = await request.json().catch(() => null);
  const parsed = formulaInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid formula', issues: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const formula = await createFormula(actor, parsed.data);
    return NextResponse.json({ formula }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
