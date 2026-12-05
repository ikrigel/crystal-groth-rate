/**
 * Formula data operations with access control.
 *
 * Every function takes the acting user first and checks `can()` before
 * touching data. Callers never query the formulas table directly.
 *
 * Visibility: an administrator sees all formulas; a researcher sees their own.
 * Sharing arrives in milestone 7.
 */
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { formulas } from '@/db/schema';
import { can, type Actor } from '@/lib/rbac';
import { ForbiddenError, NotFoundError } from './errors';
import type { FormulaInput } from './validators';

/** One stored formula row. */
export type FormulaRow = typeof formulas.$inferSelect;

/** True when `actor` may read `row`. */
function canView(actor: Actor, row: FormulaRow): boolean {
  return can(actor, 'view_all_formulas') || row.ownerId === actor.id;
}

/**
 * Lists the formulas the actor may see, most recently changed first.
 *
 * @param actor the signed-in user
 */
export async function listFormulas(actor: Actor): Promise<FormulaRow[]> {
  const db = getDb();
  const query = db.select().from(formulas);
  const rows = can(actor, 'view_all_formulas')
    ? await query.orderBy(desc(formulas.updatedAt))
    : await query.where(eq(formulas.ownerId, actor.id)).orderBy(desc(formulas.updatedAt));
  return rows;
}

/**
 * Loads one formula if the actor may see it.
 *
 * @returns the row, or null when it does not exist or is not visible to the actor
 */
export async function getFormula(actor: Actor, id: string): Promise<FormulaRow | null> {
  const [row] = await getDb().select().from(formulas).where(eq(formulas.id, id)).limit(1);
  if (!row || !canView(actor, row)) return null;
  return row;
}

/**
 * Creates a formula owned by the actor.
 *
 * @throws ForbiddenError if the actor may not create formulas
 */
export async function createFormula(actor: Actor, input: FormulaInput): Promise<FormulaRow> {
  if (!can(actor, 'create_formula')) throw new ForbiddenError();
  const [row] = await getDb()
    .insert(formulas)
    .values({
      ownerId: actor.id,
      name: input.name,
      kind: input.kind,
      expression: input.expression,
      params: input.params,
      notes: input.notes,
    })
    .returning();
  return row;
}

/**
 * Saves changes to a formula the actor owns (or any formula, for administrators).
 * Increments `version` and sets `updatedAt`.
 *
 * @throws NotFoundError if the formula is not visible to the actor
 * @throws ForbiddenError if the actor may not edit it
 */
export async function updateFormula(actor: Actor, id: string, input: FormulaInput): Promise<FormulaRow> {
  const current = await getFormula(actor, id);
  if (!current) throw new NotFoundError();
  if (!can(actor, 'edit_formula', { ownerId: current.ownerId })) throw new ForbiddenError();
  const [row] = await getDb()
    .update(formulas)
    .set({
      name: input.name,
      expression: input.expression,
      params: input.params,
      notes: input.notes,
      version: current.version + 1,
      updatedAt: new Date(),
    })
    .where(eq(formulas.id, id))
    .returning();
  return row;
}

/**
 * Deletes a formula. Same rules as editing.
 *
 * @throws NotFoundError if the formula is not visible to the actor
 * @throws ForbiddenError if the actor may not edit it
 */
export async function deleteFormula(actor: Actor, id: string): Promise<void> {
  const current = await getFormula(actor, id);
  if (!current) throw new NotFoundError();
  if (!can(actor, 'edit_formula', { ownerId: current.ownerId })) throw new ForbiddenError();
  await getDb().delete(formulas).where(eq(formulas.id, id));
}
