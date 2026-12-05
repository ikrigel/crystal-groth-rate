/**
 * Onboarding data access. Reads the user's formulas and scripts to decide
 * task status, and stores manual completions, dismissal and the "what's new"
 * acknowledgement in `user_progress`. Only the signed-in user's own rows are touched.
 */
import { count, eq, max } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { formulas, userProgress } from '@/db/schema';
import type { Actor } from '@/lib/rbac';
import { WHATS_NEW } from '@/content/whatsNew';
import { isManualStepId, tourStatus, type TourFacts, type TourStatus } from './steps';

/** Everything the dashboard needs to render the guide. */
export interface TourView {
  status: TourStatus;
  dismissed: boolean;
  /** Release notes to show now, or null when already acknowledged or none exist. */
  whatsNew: readonly string[] | null;
  version: string;
}

/**
 * Loads the guide state for one user.
 *
 * @param actor the signed-in user
 * @param version the running app version (selects the "what's new" notes)
 */
export async function loadTour(actor: Actor, version: string): Promise<TourView> {
  const db = getDb();
  const byKind = await db
    .select({ kind: formulas.kind, n: count(), top: max(formulas.version) })
    .from(formulas)
    .where(eq(formulas.ownerId, actor.id))
    .groupBy(formulas.kind);
  const progress = await loadProgress(actor.id);

  const facts: TourFacts = {
    formulaCount: Number(byKind.find((r) => r.kind === 'formula')?.n ?? 0),
    scriptCount: Number(byKind.find((r) => r.kind === 'script')?.n ?? 0),
    maxVersion: Math.max(0, ...byKind.map((r) => Number(r.top ?? 0))),
    manualDone: progress?.completedSteps ?? [],
  };
  const seen = progress?.seenVersion ?? null;
  return {
    status: tourStatus(facts),
    dismissed: Boolean(progress?.dismissedAt),
    whatsNew: seen === version ? null : (WHATS_NEW[version] ?? null),
    version,
  };
}

/**
 * Marks a manual task as done. Idempotent.
 *
 * @param actor the signed-in user
 * @param stepId id of a manual task (checked by the caller with `isManualStepId`)
 */
export async function recordManualStep(actor: Actor, stepId: string): Promise<void> {
  if (!isManualStepId(stepId)) throw new Error(`Not a manual task: ${stepId}`);
  const current = (await loadProgress(actor.id))?.completedSteps ?? [];
  const next = current.includes(stepId) ? current : [...current, stepId];
  await saveProgress(actor.id, { completedSteps: next });
}

/**
 * Hides or shows the guide.
 * @param actor the signed-in user
 * @param dismissed true to hide, false to show again
 */
export async function setGuideDismissed(actor: Actor, dismissed: boolean): Promise<void> {
  await saveProgress(actor.id, { dismissedAt: dismissed ? new Date() : null });
}

/**
 * Records that the user has read the release notes for `version`.
 * @param actor the signed-in user
 * @param version release whose notes were shown
 */
export async function markWhatsNewSeen(actor: Actor, version: string): Promise<void> {
  await saveProgress(actor.id, { seenVersion: version });
}

/** Reads the user's progress row, or null if none exists yet. */
async function loadProgress(userId: string) {
  const [row] = await getDb().select().from(userProgress).where(eq(userProgress.userId, userId)).limit(1);
  return row ?? null;
}

/**
 * Inserts or updates the progress row with the given fields.
 * @param userId owner of the row
 * @param patch fields to set
 */
async function saveProgress(
  userId: string,
  patch: Partial<Pick<typeof userProgress.$inferInsert, 'completedSteps' | 'dismissedAt' | 'seenVersion'>>,
): Promise<void> {
  const now = new Date();
  await getDb()
    .insert(userProgress)
    .values({ userId, ...patch, updatedAt: now })
    .onConflictDoUpdate({ target: userProgress.userId, set: { ...patch, updatedAt: now } });
}
