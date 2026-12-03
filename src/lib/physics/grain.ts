/**
 * Grain-size thermodynamics: surface-to-volume ratio and phase stability.
 *
 * Seminar, "grain size as a phase stabilizer": for a particle of area a and
 * volume v the parameter
 *
 *     Λ = a / v
 *
 * is the surface-to-volume ratio. For a sphere of diameter d this is Λ = 6/d.
 * The free energy per particle becomes
 *
 *     G = E_b + Λ · E_s + PV − TS
 *
 * where E_b is bulk energy and E_s is surface energy per unit area. Large
 * grains (Λ → 0) follow bulk thermodynamics. Nano-grains (Λ ≫ 0) are dominated
 * by the surface term, so a phase with lower surface energy can be stable there
 * even if it is metastable in bulk. This is why anatase (low surface energy) is
 * stable at nano-size and transforms to rutile on growth.
 *
 * Two phases A and B cross when E_bA + Λ·E_sA = E_bB + Λ·E_sB, giving the
 * critical Λ and grain size:
 *
 *     Λ_c = (E_bB − E_bA) / (E_sA − E_sB),   d_c = 6 / Λ_c
 */

/** Bulk and surface energy terms for one phase. */
export interface PhaseEnergy {
  /** Bulk energy per unit mass or mole (any consistent unit), `E_b`. */
  bulk: number;
  /** Surface energy per unit area (same energy unit per area), `E_s`. */
  surface: number;
}

/**
 * Surface-to-volume ratio Λ = a/v for a sphere of diameter `d`.
 * @param d diameter, m
 * @returns Λ in m⁻¹
 */
export function surfaceToVolume(d: number): number {
  if (d <= 0) return Infinity;
  return 6 / d;
}

/**
 * Size-dependent energy per unit mass for one phase: E_b + Λ·E_s.
 *
 * @param phase bulk and surface energies
 * @param d diameter, m
 */
export function phaseEnergyAtSize(phase: PhaseEnergy, d: number): number {
  return phase.bulk + surfaceToVolume(d) * phase.surface;
}

/**
 * Which of two phases is more stable at a given grain diameter.
 *
 * @returns "A" or "B", or "tie" when the energies are exactly equal
 */
export function stablePhaseAtSize(a: PhaseEnergy, b: PhaseEnergy, d: number): 'A' | 'B' | 'tie' {
  const ea = phaseEnergyAtSize(a, d);
  const eb = phaseEnergyAtSize(b, d);
  if (ea === eb) return 'tie';
  return ea < eb ? 'A' : 'B';
}

/**
 * Critical grain diameter d_c at which phases A and B exchange stability.
 * Returns Infinity when the surface-energy difference is zero (no crossover).
 *
 * @param a phase A energies (typically the nano-stable phase, e.g. anatase)
 * @param b phase B energies (typically the bulk-stable phase, e.g. rutile)
 * @returns critical diameter in the same length unit as the surface energy derivation
 */
export function criticalDiameter(a: PhaseEnergy, b: PhaseEnergy): number {
  const dSurface = a.surface - b.surface;
  if (dSurface === 0) return Infinity;
  const lambdaC = (b.bulk - a.bulk) / dSurface;
  if (lambdaC <= 0) return Infinity;
  return 6 / lambdaC;
}
