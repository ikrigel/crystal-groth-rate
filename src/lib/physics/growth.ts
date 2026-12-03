/**
 * Linear crystal growth rate G(T), the speed at which a crystal face advances.
 *
 * Two factors are combined:
 *
 *   1. Thermally activated attachment of atoms to the interface:
 *        exp(−Q / (R·T))     (Arrhenius; Q is the molar activation energy, J/mol)
 *   2. Thermodynamic driving force of the transformation:
 *        (1 − exp(−ΔG_m / (R·T)))   with ΔG_m = ΔH_m·(T_m − T)/T_m  (J/mol)
 *
 * The first term rises with T (atoms are mobile enough to attach); the second
 * falls to 0 at T_m (no driving force). The product therefore has a maximum
 * below T_m, which is why fast growth at intermediate temperatures gives
 * coarse grains and slow growth at low temperature gives fine ones.
 *
 * `G0` is a pre-factor in m/s.
 */
import { R_J } from './constants';

/** Parameters of the linear growth model. */
export interface GrowthParams {
  /** Pre-exponential growth factor G0, m/s. */
  g0: number;
  /** Molar activation energy for attachment Q, J/mol. */
  activationJPerMol: number;
  /** Molar enthalpy of transformation ΔH_m, J/mol. */
  deltaHmJPerMol: number;
  /** Equilibrium transition temperature T_m, K. */
  tmK: number;
}

/**
 * Linear growth rate G(T) in m/s. Returns 0 at or above T_m and for T ≤ 0.
 *
 * @param tK temperature, K
 * @param p growth parameters
 */
export function growthRate(tK: number, p: GrowthParams): number {
  if (tK <= 0 || tK >= p.tmK) return 0;
  const drive = p.deltaHmJPerMol * (p.tmK - tK) / p.tmK; // ΔG_m, J/mol
  const attach = Math.exp(-p.activationJPerMol / (R_J * tK));
  const thermo = 1 - Math.exp(-drive / (R_J * tK));
  return p.g0 * attach * thermo;
}

/**
 * Pure Arrhenius form G(T) = A·exp(−B/T), the empirical fit used by the seminar
 * (ln G linear in 1/T). Here B = Q/R in kelvin.
 *
 * @param tK temperature, K
 * @param a pre-exponential factor A, same units as the result
 * @param bK slope B = Q/R, K
 */
export function arrheniusGrowth(tK: number, a: number, bK: number): number {
  return a * Math.exp(-bK / tK);
}
