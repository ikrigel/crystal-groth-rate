/**
 * Reference data taken from the seminar "Characterization of nanocrystalline
 * structures obtained by sol-gel technique in TiO₂–NiO system" (L. Herman, 2009).
 *
 * These presets seed the demo formulas and let users compare their model with
 * measured values. Each value is cited to a slide in its comment.
 */

/**
 * Arrhenius fit of grain size vs firing temperature for TiO₂ with 80 mol% NiO
 * (slide 33). Fit form: y = A₀·exp(−Q/RT) with the reported constants.
 * Note the slide's fitted slope 2.4005 is per (1000/T), giving B = Q/R ≈ 2400 K.
 */
export const SEMINAR_GRAIN_ARRHENIUS = {
  /** Pre-exponential A₀ in nm (slide 33). */
  a0Nm: 410.69,
  /** Activation energy Q in cal/mol (slide 33). */
  qCalPerMol: 4765,
  /** Fit coefficient R² reported on slide 33. */
  r2: 0.9934,
} as const;

/**
 * Crystal phases identified in the seminar's TiO₂–NiO system (slide 43).
 * `grain` is the size regime in which each phase was observed.
 */
export const SEMINAR_PHASES = [
  { symbol: 'A', name: 'Anatase', formula: 'NixTi1-xO2-x', grain: 'nano' },
  { symbol: 'B', name: 'Ilmenite (NiTiO₃)', formula: 'NiTiO3', grain: 'micro' },
  { symbol: 'C', name: 'NaCl (rocksalt)', formula: 'NixTi1-xO2-x', grain: 'nano+micro' },
  { symbol: 'R', name: 'Rutile', formula: 'TiO2', grain: 'micro' },
] as const;

/**
 * Seminar slide 21: temperature at which rutile first appears, and at which
 * anatase is fully gone, as a function of mol% NiO. Points are [mol%, °C].
 */
export const SEMINAR_TRANSITIONS = {
  rutileStart: [
    [0, 700], [10, 600], [15, 500], [33, 500], [40, 600], [50, 500], [60, 500],
  ],
  anataseStop: [
    [0, 1000], [10, 900], [15, 900], [33, 900], [40, 800], [50, 900], [60, 700],
  ],
} as const;

/**
 * Grain sizes measured by SEM/TEM/XRPD for pure TiO₂ (slide 43 summary table),
 * in nm, keyed by firing temperature in °C.
 */
export const SEMINAR_TIO2_GRAIN_NM: Record<number, number> = {
  400: 10, 600: 30, 800: 100, 1000: 550,
};
