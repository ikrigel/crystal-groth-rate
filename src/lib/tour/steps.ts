/**
 * The onboarding tasks and how each one is detected.
 *
 * Three tasks are detected from the user's own data (formulas, scripts,
 * saved versions). The simulation task cannot be seen on the server, so the
 * simulation page records it when the user first presses Play.
 *
 * This file is pure: it takes facts and returns status, so it can be tested
 * without a database.
 */

/** How a task is decided. */
export type Detect = 'formula' | 'script' | 'version' | 'manual';

/** One onboarding task. */
export interface TourStep {
  id: string;
  title: string;
  detail: string;
  href: string;
  detect: Detect;
}

/** The tasks, in the order a new user should meet them. */
export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'first-formula',
    title: 'Create your first formula',
    detail: 'Give it a name and an expression. Parameters are filled in for you.',
    href: '/formulas',
    detect: 'formula',
  },
  {
    id: 'first-script',
    title: 'Write a short script',
    detail: 'A script has steps, loops and switch. Try a for loop that prints values.',
    href: '/formulas',
    detect: 'script',
  },
  {
    id: 'save-version',
    title: 'Save a change',
    detail: 'Every save adds a version, so you can see how your work evolved.',
    href: '/formulas',
    detect: 'version',
  },
  {
    id: 'run-simulation',
    title: 'Play the grain-growth simulation',
    detail: 'Press Play and watch nuclei grow until the grains meet.',
    href: '/simulate',
    detect: 'manual',
  },
];

/** Counts the server gathers about one user, used to decide task status. */
export interface TourFacts {
  /** Formulas owned by the user. */
  formulaCount: number;
  /** Scripts owned by the user. */
  scriptCount: number;
  /** Highest version number among the user's formulas and scripts (0 if none). */
  maxVersion: number;
  /** Ids of manual tasks the user has completed. */
  manualDone: readonly string[];
}

/** A task with its completion state. */
export interface TourStepStatus extends TourStep {
  done: boolean;
}

/** Overall tour state. */
export interface TourStatus {
  steps: TourStepStatus[];
  completed: number;
  total: number;
  allDone: boolean;
}

/**
 * Decides whether one task is done.
 *
 * @param step the task
 * @param facts the user's counts and manual completions
 */
export function isStepDone(step: TourStep, facts: TourFacts): boolean {
  switch (step.detect) {
    case 'formula': return facts.formulaCount > 0;
    case 'script': return facts.scriptCount > 0;
    case 'version': return facts.maxVersion >= 2;
    case 'manual': return facts.manualDone.includes(step.id);
  }
}

/**
 * Builds the checklist with completion flags.
 *
 * @param facts the user's counts and manual completions
 * @param steps tasks to evaluate (defaults to TOUR_STEPS)
 */
export function tourStatus(facts: TourFacts, steps: readonly TourStep[] = TOUR_STEPS): TourStatus {
  const out = steps.map((s) => ({ ...s, done: isStepDone(s, facts) }));
  const completed = out.filter((s) => s.done).length;
  return { steps: out, completed, total: out.length, allDone: completed === out.length };
}

/**
 * True if `id` names a task that the client may mark complete (manual tasks only).
 * @param id candidate task id
 */
export function isManualStepId(id: string): boolean {
  return TOUR_STEPS.some((s) => s.id === id && s.detect === 'manual');
}
