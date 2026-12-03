/**
 * Scherrer equation: crystallite size from X-ray diffraction line broadening.
 *
 *     L = K·λ / (β · cos θ)
 *
 * - L: mean crystallite size (same length unit as λ)
 * - K: shape factor, typically 0.89–1.0 (default 0.9)
 * - λ: X-ray wavelength (Cu Kα = 0.15406 nm)
 * - β: peak full width at half maximum (FWHM), in RADIANS, after subtracting
 *      instrumental broadening
 * - θ: Bragg angle (half of the 2θ peak position), in RADIANS
 *
 * Seminar slide 10 uses this relation. It is accurate only for crystallites
 * below ~100 nm; larger grains give a broadening too small to measure, which is
 * why the seminar notes XRPD results are "out of range" above 100 nm.
 */
import { CU_KA_NM } from './constants';

/** Default Scherrer shape factor K. */
export const SCHERRER_K = 0.9;

/** Converts degrees to radians. */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Crystallite size by the Scherrer equation.
 *
 * @param fwhmDeg peak FWHM in degrees of 2θ (instrumental broadening already removed)
 * @param twoThetaDeg peak position 2θ in degrees
 * @param wavelengthNm X-ray wavelength, nm (defaults to Cu Kα)
 * @param shape shape factor K
 * @returns crystallite size in nm, or Infinity for a zero-width peak
 */
export function scherrerSizeNm(
  fwhmDeg: number,
  twoThetaDeg: number,
  wavelengthNm: number = CU_KA_NM,
  shape: number = SCHERRER_K,
): number {
  const beta = degToRad(fwhmDeg);
  const theta = degToRad(twoThetaDeg / 2);
  if (beta <= 0 || Math.cos(theta) <= 0) return Infinity;
  return (shape * wavelengthNm) / (beta * Math.cos(theta));
}
