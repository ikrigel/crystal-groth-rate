/**
 * Atomic excitation model.
 *
 * Atoms at the growing surface are thermally excited: their vibrational
 * energy is of order k_B·T. Each surface process (adatom hop, detachment,
 * incorporation into the lattice) is a thermally activated jump with rate
 *
 *     k = ν · exp(−E_a / k_B T)
 *
 * where ν is an attempt frequency (≈ 10¹³ s⁻¹ for lattice vibrations).
 * An optional external (e.g. electronic or photo) excitation with energy
 * E_exc lowers the effective barrier by a fraction η of that energy:
 *
 *     E_eff = E_a − η · E_exc
 *
 * Energies here are in eV, temperatures in K.
 */
import { KB_EV } from './constants';

/** Typical lattice vibration attempt frequency, s⁻¹. */
export const DEFAULT_ATTEMPT_FREQUENCY = 1e13;

/**
 * Boltzmann factor exp(−E / k_B T) for an energy in eV.
 * Returns 0 for T ≤ 0 with E > 0 (no thermal population at absolute zero).
 *
 * @param energyEv activation or excitation energy, eV (≥ 0)
 * @param temperatureK temperature, K
 * @returns the dimensionless probability weight, in [0, 1]
 */
export function boltzmannFactor(energyEv: number, temperatureK: number): number {
  if (temperatureK <= 0) return energyEv > 0 ? 0 : 1;
  return Math.exp(-energyEv / (KB_EV * temperatureK));
}

/**
 * Thermally activated rate of a surface process, k = ν·exp(−E_a/k_B T).
 *
 * @param activationEv activation energy of the process, eV
 * @param temperatureK temperature, K
 * @param attemptHz attempt frequency ν, s⁻¹
 * @returns rate in s⁻¹
 */
export function arrheniusRate(
  activationEv: number,
  temperatureK: number,
  attemptHz: number = DEFAULT_ATTEMPT_FREQUENCY,
): number {
  return attemptHz * boltzmannFactor(activationEv, temperatureK);
}

/**
 * Effective activation energy after an external excitation lowers the barrier.
 *
 * @param activationEv thermal activation energy, eV
 * @param excitationEv external excitation energy, eV (≥ 0)
 * @param coupling fraction η in [0, 1] of the excitation that acts on this process
 * @returns E_eff in eV, clamped at 0 (a barrier cannot become negative)
 */
export function effectiveBarrier(
  activationEv: number,
  excitationEv: number,
  coupling: number,
): number {
  const eta = Math.min(Math.max(coupling, 0), 1);
  return Math.max(activationEv - eta * excitationEv, 0);
}

/**
 * Fraction of surface atoms in the excited state for a two-level system with
 * level spacing ΔE. The Boltzmann two-level result is
 *
 *     f = exp(−ΔE/kT) / (1 + exp(−ΔE/kT))
 *
 * which tends to 0.5 when ΔE ≪ kT and to 0 when ΔE ≫ kT.
 *
 * @param gapEv energy gap between ground and excited state, eV
 * @param temperatureK temperature, K
 * @returns excited fraction in [0, 0.5]
 */
export function excitedFraction(gapEv: number, temperatureK: number): number {
  const w = boltzmannFactor(gapEv, temperatureK);
  return w / (1 + w);
}

/**
 * Surface-process rates for one temperature and barrier set. Useful for
 * displaying the kinetic picture in the simulation's excitation panel.
 *
 * @param temperatureK temperature, K
 * @param barriers activation energies in eV for each process
 * @param attemptHz attempt frequency, s⁻¹
 * @returns rates in s⁻¹ for diffusion (hop), detachment and incorporation
 */
export function surfaceRates(
  temperatureK: number,
  barriers: { diffusionEv: number; detachmentEv: number; incorporationEv: number },
  attemptHz: number = DEFAULT_ATTEMPT_FREQUENCY,
) {
  return {
    diffusion: arrheniusRate(barriers.diffusionEv, temperatureK, attemptHz),
    detachment: arrheniusRate(barriers.detachmentEv, temperatureK, attemptHz),
    incorporation: arrheniusRate(barriers.incorporationEv, temperatureK, attemptHz),
  };
}
