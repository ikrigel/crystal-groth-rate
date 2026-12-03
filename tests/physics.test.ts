import { describe, expect, it } from 'vitest';
import { boltzmannFactor, effectiveBarrier, excitedFraction } from '../src/lib/physics/excitation';
import { KB_EV, R_CAL } from '../src/lib/physics/constants';
import {
  criticalRadius, drivingForce, nucleationBarrier, nucleationRate, type NucleationParams,
} from '../src/lib/physics/nucleation';
import { growthRate, type GrowthParams } from '../src/lib/physics/growth';
import {
  finalGrainSizeContinuous, finalGrainSizeSaturated, jmakFractionContinuous,
  timeToFractionContinuous,
} from '../src/lib/physics/jmak';
import { criticalDiameter, stablePhaseAtSize, surfaceToVolume } from '../src/lib/physics/grain';
import { scherrerSizeNm } from '../src/lib/physics/scherrer';
import { SEMINAR_GRAIN_ARRHENIUS } from '../src/lib/physics/presets';

const nuc: NucleationParams = {
  gamma: 0.1, deltaHv: 1e9, tmK: 1500, diffusionBarrierJ: 0.5 * 1.602e-19, preFactor: 1e30,
};
const grow: GrowthParams = { g0: 1e-6, activationJPerMol: 2e4, deltaHmJPerMol: 3e4, tmK: 1500 };

describe('excitation', () => {
  it('Boltzmann factor is exp(-1) when E = kT', () => {
    const kT = KB_EV * 1000;
    expect(boltzmannFactor(kT, 1000)).toBeCloseTo(Math.exp(-1), 12);
  });

  it('two-level excited fraction is 0.5 at zero gap and vanishes for large gaps', () => {
    expect(excitedFraction(0, 1000)).toBeCloseTo(0.5, 12);
    expect(excitedFraction(10, 300)).toBeLessThan(1e-6);
  });

  it('external excitation lowers the barrier but never below zero', () => {
    expect(effectiveBarrier(1.0, 0.4, 0.5)).toBeCloseTo(0.8, 12);
    expect(effectiveBarrier(0.2, 5, 1)).toBe(0);
  });
});

describe('nucleation', () => {
  it('has no driving force at or above the transition temperature', () => {
    expect(drivingForce(1500, nuc)).toBe(0);
    expect(nucleationRate(1600, nuc)).toBe(0);
    expect(criticalRadius(1600, nuc)).toBe(Infinity);
  });

  it('nucleation barrier falls as undercooling grows', () => {
    expect(nucleationBarrier(1300, nuc)).toBeLessThan(nucleationBarrier(1450, nuc));
  });

  it('critical radius is -2γ/ΔGv and is positive', () => {
    const r = criticalRadius(1400, nuc);
    expect(r).toBeGreaterThan(0);
    expect(r).toBeCloseTo((-2 * nuc.gamma) / drivingForce(1400, nuc), 15);
  });
});

describe('growth', () => {
  it('is zero at T_m and at absolute zero', () => {
    expect(growthRate(1500, grow)).toBe(0);
    expect(growthRate(0, grow)).toBe(0);
  });

  it('peaks at an intermediate temperature (fast-growth regime)', () => {
    const mid = growthRate(1000, grow);
    expect(mid).toBeGreaterThan(growthRate(1400, grow));
    expect(mid).toBeGreaterThan(growthRate(300, grow));
  });

  it('seminar Arrhenius fit reproduces Q ≈ 4765 cal/mol from its slope', () => {
    // Slide 33: ln y = ln A − 2.4005·(1000/T) ⇒ Q = 2400.5·R (cal/mol)
    const qFromSlope = 2400.5 * R_CAL;
    expect(Math.abs(qFromSlope - SEMINAR_GRAIN_ARRHENIUS.qCalPerMol) / 4765).toBeLessThan(0.005);
  });
});

describe('JMAK impingement and grain size', () => {
  it('transformed fraction is 0 at t=0, monotone in t, and bounded by 1', () => {
    const i = 1e12, g = 1e-6;
    expect(jmakFractionContinuous(i, g, 0)).toBe(0);
    const xs = [1, 5, 10, 20].map((t) => jmakFractionContinuous(i, g, t));
    for (let k = 1; k < xs.length; k++) expect(xs[k]).toBeGreaterThan(xs[k - 1]);
    expect(xs[xs.length - 1]).toBeLessThanOrEqual(1);
  });

  it('time to 99% transformed inverts the JMAK law', () => {
    const i = 1e12, g = 1e-6;
    const t99 = timeToFractionContinuous(i, g, 0.99);
    expect(jmakFractionContinuous(i, g, t99)).toBeCloseTo(0.99, 6);
  });

  it('faster growth gives coarser grains; more nucleation gives finer grains', () => {
    const base = finalGrainSizeContinuous(1e12, 1e-6);
    expect(finalGrainSizeContinuous(1e12, 2e-6)).toBeGreaterThan(base);
    expect(finalGrainSizeContinuous(2e12, 1e-6)).toBeLessThan(base);
    // Scaling is d ∝ (G/I)^(1/4): doubling G multiplies d by 2^(1/4)
    expect(finalGrainSizeContinuous(1e12, 2e-6) / base).toBeCloseTo(2 ** 0.25, 10);
  });

  it('site-saturated grain size decreases with nucleus density', () => {
    expect(finalGrainSizeSaturated(1e18)).toBeLessThan(finalGrainSizeSaturated(1e15));
  });
});

describe('grain thermodynamics', () => {
  it('surface-to-volume ratio of a sphere is 6/d', () => {
    expect(surfaceToVolume(6e-9)).toBeCloseTo(1e9, 0);
  });

  it('nano-grains favour the low-surface-energy phase; large grains favour the bulk-stable one', () => {
    const anatase = { bulk: 0, surface: 2 };
    const rutile = { bulk: 1, surface: 1 };
    expect(criticalDiameter(anatase, rutile)).toBeCloseTo(6, 12);
    expect(stablePhaseAtSize(anatase, rutile, 60)).toBe('A');
    expect(stablePhaseAtSize(anatase, rutile, 1)).toBe('B');
  });
});

describe('Scherrer', () => {
  it('gives ~16.5 nm for FWHM 0.5° at 2θ = 30° with Cu Kα', () => {
    expect(scherrerSizeNm(0.5, 30)).toBeCloseTo(16.45, 1);
  });
});
