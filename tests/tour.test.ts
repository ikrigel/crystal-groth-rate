import { describe, expect, it } from 'vitest';
import { isManualStepId, isStepDone, TOUR_STEPS, tourStatus, type TourFacts } from '../src/lib/tour/steps';
import { WHATS_NEW } from '../src/content/whatsNew';
import { APP_VERSION } from '../src/lib/version';

const none: TourFacts = { formulaCount: 0, scriptCount: 0, maxVersion: 0, manualDone: [] };
const step = (id: string) => TOUR_STEPS.find((s) => s.id === id)!;

describe('onboarding tasks', () => {
  it('detects formula, script and version tasks from the user data', () => {
    expect(isStepDone(step('first-formula'), none)).toBe(false);
    expect(isStepDone(step('first-formula'), { ...none, formulaCount: 1 })).toBe(true);
    expect(isStepDone(step('first-script'), { ...none, scriptCount: 1 })).toBe(true);
    expect(isStepDone(step('save-version'), { ...none, maxVersion: 1 })).toBe(false);
    expect(isStepDone(step('save-version'), { ...none, maxVersion: 2 })).toBe(true);
  });

  it('marks the simulation task done only when it was recorded', () => {
    expect(isStepDone(step('run-simulation'), none)).toBe(false);
    expect(isStepDone(step('run-simulation'), { ...none, manualDone: ['run-simulation'] })).toBe(true);
  });

  it('counts progress and reports when everything is done', () => {
    const partial = tourStatus({ ...none, formulaCount: 2 });
    expect(partial.completed).toBe(1);
    expect(partial.allDone).toBe(false);
    const all = tourStatus({ formulaCount: 1, scriptCount: 1, maxVersion: 3, manualDone: ['run-simulation'] });
    expect(all.completed).toBe(all.total);
    expect(all.allDone).toBe(true);
  });

  it('accepts only manual task ids from the client', () => {
    expect(isManualStepId('run-simulation')).toBe(true);
    expect(isManualStepId('first-formula')).toBe(false);
    expect(isManualStepId('made-up')).toBe(false);
  });
});

describe('what\'s new notes', () => {
  it('has notes for the running version, so the upgrade card is never empty', () => {
    expect(WHATS_NEW[APP_VERSION]?.length ?? 0).toBeGreaterThan(0);
  });
});
