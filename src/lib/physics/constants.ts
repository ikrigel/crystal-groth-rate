/**
 * Physical constants used by the crystal-growth models.
 *
 * Unit conventions across `lib/physics`:
 * - Temperature: kelvin (K). Celsius inputs are converted with `celsiusToKelvin`.
 * - Thermal energies: joules (J) via `KB_J`, or electron-volts (eV) via `KB_EV`.
 * - Molar energies: J/mol via `R_J`; the seminar's Arrhenius fit uses cal/mol via `R_CAL`.
 * - Lengths: metres (m), except grain sizes which are usually shown in nanometres (nm).
 */

/** Boltzmann constant in J/K. */
export const KB_J = 1.380649e-23;

/** Boltzmann constant in eV/K. Used when activation energies are given in eV. */
export const KB_EV = 8.617333262e-5;

/** Gas constant in J/(mol·K). */
export const R_J = 8.314462618;

/** Gas constant in cal/(mol·K). The seminar's Arrhenius fit (Q = 4765 cal/mol) uses this. */
export const R_CAL = 1.987204;

/** Avogadro's number, 1/mol. */
export const AVOGADRO = 6.02214076e23;

/** Default X-ray wavelength (Cu Kα) in nm, used by the Scherrer helper. */
export const CU_KA_NM = 0.15406;

/**
 * Converts degrees Celsius to kelvin.
 * @param celsius temperature in °C
 * @returns temperature in K
 */
export function celsiusToKelvin(celsius: number): number {
  return celsius + 273.15;
}
