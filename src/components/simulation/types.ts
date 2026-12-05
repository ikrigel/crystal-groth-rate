/**
 * Settings the user controls on the simulation page. Rates are stored as
 * log10 values because the sliders work on a log scale.
 */
export interface SimParams {
  /** log10 of the volumetric nucleation rate I (m⁻³·s⁻¹). */
  log10I: number;
  /** log10 of the growth speed G (m/s). */
  log10G: number;
  /** Cells per side: 128 or 256. */
  gridSize: number;
  /** Seed for nucleation sites. */
  seed: number;
  /** Simulation steps computed per animation frame. */
  stepsPerFrame: number;
}

/** Starting settings: 1 nucleus per mm² per second, growth 1 µm/s. */
export const DEFAULT_PARAMS: SimParams = {
  log10I: 12,
  log10G: -6,
  gridSize: 128,
  seed: 1,
  stepsPerFrame: 4,
};
