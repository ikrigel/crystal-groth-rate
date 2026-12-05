/**
 * "What's new" notes, keyed by version. Shown once to each user after an
 * upgrade. Keep an entry for every release that adds user-visible features;
 * tests/tour.test.ts checks that the current version has one.
 */
export const WHATS_NEW: Record<string, readonly string[]> = {
  '1.5.0': [
    'Fit a formula to your measured data: paste results, compare candidate forms, and save the best one.',
    'Each fit is checked automatically. The notes of a saved fit keep its source and data.',
  ],
  '1.4.0': [
    'Getting-started checklist on the dashboard: your first formula, script, saved change and simulation.',
    'Hide or show the guide at any time.',
  ],
  '1.3.0': [
    'Grain-growth simulation page: watch nuclei grow until grains meet.',
    'Record the simulation to a WebM video and download it.',
  ],
  '1.2.0': [
    'Scripts: steps, loops and switch, with live output as you type.',
    'Formulas and scripts share one list; choose the type when you create one.',
  ],
  '1.1.0': [
    'Formula builder with live results and parameters.',
    'Sign-in with Google and admin or researcher roles.',
  ],
};
