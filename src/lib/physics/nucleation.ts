/**
 * Classical nucleation theory.
 *
 * A new crystal nucleus must create a surface (cost ∝ r²) while releasing
 * bulk free energy (∝ r³). For a sphere of radius r:
 *
 *     ΔG(r) = (4/3)π r³ · ΔG_v + 4π r² γ      (ΔG_v < 0 when driving force exists)
 *
 * The maximum of ΔG(r) gives the critical radius and barrier:
 *
 *     r* = −2γ / ΔG_v ,   ΔG* = 16π γ³ / (3 ΔG_v²)
 *
 * The steady nucleation rate per unit volume and time is
 *
 *     I(T) = I₀ · exp( −(ΔG* + E_d) / k_B T )
 *
 * where E_d is the diffusion barrier that atoms must cross to reach the nucleus.
 * I₀ is a pre-factor (site density × attempt frequency), in m⁻³s⁻¹.
 *
 * Driving force uses the standard linear approximation
 *     ΔG_v(T) = ΔH_m · (T_m − T) / T_m
 * with ΔH_m the volumetric enthalpy of fusion/transformation (J/m³) and T_m
 * the equilibrium transition temperature. Above T_m there is no driving force.
 */
import { KB_J } from './constants';

/** Inputs for the nucleation model. All SI units. */
export interface NucleationParams {
  /** Interfacial energy nucleus/melt, J/m². */
  gamma: number;
  /** Volumetric enthalpy of transformation, J/m³. */
  deltaHv: number;
  /** Equilibrium transition temperature, K. */
  tmK: number;
  /** Diffusion barrier to reach the nucleus, J (not eV). */
  diffusionBarrierJ: number;
  /** Pre-exponential factor I₀, m⁻³s⁻¹. */
  preFactor: number;
}

/**
 * Volumetric driving force ΔG_v(T) in J/m³ (negative means favourable).
 * Returns 0 at or above the transition temperature.
 *
 * @param tK temperature, K
 * @param p nucleation parameters (uses `deltaHv` and `tmK`)
 */
export function drivingForce(tK: number, p: Pick<NucleationParams, 'deltaHv' | 'tmK'>): number {
  if (tK >= p.tmK) return 0;
  return -(p.deltaHv * (p.tmK - tK)) / p.tmK;
}

/**
 * Critical radius r* = −2γ/ΔG_v, in metres. Returns Infinity when there is no
 * driving force, meaning no nucleus is stable.
 *
 * @param tK temperature, K
 * @param p nucleation parameters
 */
export function criticalRadius(tK: number, p: NucleationParams): number {
  const dGv = drivingForce(tK, p);
  if (dGv >= 0) return Infinity;
  return (-2 * p.gamma) / dGv;
}

/**
 * Nucleation barrier ΔG* = 16πγ³ / (3ΔG_v²), in joules.
 * Returns Infinity when there is no driving force.
 *
 * @param tK temperature, K
 * @param p nucleation parameters
 */
export function nucleationBarrier(tK: number, p: NucleationParams): number {
  const dGv = drivingForce(tK, p);
  if (dGv >= 0) return Infinity;
  return (16 * Math.PI * p.gamma ** 3) / (3 * dGv * dGv);
}

/**
 * Steady-state nucleation rate I(T) in m⁻³s⁻¹.
 *
 * The exponent combines the nucleation barrier and the diffusion barrier. It is
 * evaluated in log-space first, so very large barriers underflow cleanly to 0
 * rather than producing NaN.
 *
 * @param tK temperature, K
 * @param p nucleation parameters
 * @returns nucleation rate per unit volume and time
 */
export function nucleationRate(tK: number, p: NucleationParams): number {
  if (tK <= 0) return 0;
  const barrier = nucleationBarrier(tK, p) + p.diffusionBarrierJ;
  if (!Number.isFinite(barrier)) return 0;
  const exponent = -barrier / (KB_J * tK);
  return p.preFactor * Math.exp(exponent);
}
