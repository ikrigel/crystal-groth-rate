import { describe, expect, it } from 'vitest';
import { GrainSimulation, type SimConfig } from '../src/lib/simulation/grains';
import { mulberry32, poisson } from '../src/lib/simulation/rng';

/** Base configuration: 1 mm square, film thickness 1 µm, I = 1e12 m⁻³s⁻¹. */
function config(overrides: Partial<SimConfig> = {}): SimConfig {
  return { gridSize: 128, lengthM: 1e-3, nucleationPerM3S: 1e12, thicknessM: 1e-6, seed: 42, ...overrides };
}

/** Runs `totalS` of simulated time at constant growth speed. */
function run(sim: GrainSimulation, totalS: number, dtS: number, growth: number): void {
  const steps = Math.round(totalS / dtS);
  for (let i = 0; i < steps; i++) sim.step(dtS, growth);
}

describe('random numbers', () => {
  it('gives the same sequence for the same seed, within [0, 1)', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('draws Poisson samples with the requested mean', () => {
    const rng = mulberry32(1);
    let sum = 0;
    const n = 5000;
    for (let i = 0; i < n; i++) sum += poisson(4, rng);
    expect(Math.abs(sum / n - 4)).toBeLessThan(0.2);
  });
});

describe('nucleation and growth', () => {
  it('creates no grains without nucleation', () => {
    const sim = new GrainSimulation(config({ nucleationPerM3S: 0 }));
    run(sim, 10, 0.5, 1e-6);
    expect(sim.grainCount).toBe(0);
    expect(sim.transformed).toBe(0);
  });

  it('grows a single grain as a disc of radius G·t', () => {
    // 400 × 400 cells over 1 mm: cell = 2.5 µm. G·t = 100 µm = 40 cells.
    const sim = new GrainSimulation({ ...config({ gridSize: 400, nucleationPerM3S: 0 }) });
    expect(sim.seedGrain(200, 200)).toBe(true);
    run(sim, 100, 1, 1e-6);
    const cells = sim.transformed * 400 * 400;
    const expected = Math.PI * 40 * 40;
    expect(Math.abs(cells / expected - 1)).toBeLessThan(0.05);
  });

  it('never transforms more than the whole domain, and the fraction only grows', () => {
    const sim = new GrainSimulation(config());
    let last = 0;
    for (let i = 0; i < 200; i++) {
      sim.step(0.5, 1e-6);
      expect(sim.transformed).toBeLessThanOrEqual(1);
      expect(sim.transformed).toBeGreaterThanOrEqual(last);
      last = sim.transformed;
    }
  });

  it('does not seed a grain on already transformed material', () => {
    const sim = new GrainSimulation(config({ nucleationPerM3S: 0 }));
    expect(sim.seedGrain(5, 5)).toBe(true);
    expect(sim.seedGrain(5, 5)).toBe(false);
  });

  it('is reproducible for the same seed', () => {
    const a = new GrainSimulation(config());
    const b = new GrainSimulation(config());
    run(a, 50, 0.5, 1e-6);
    run(b, 50, 0.5, 1e-6);
    expect(a.stats()).toEqual(b.stats());
  });
});

describe('microstructure invariants', () => {
  it('faster growth gives coarser grains (same nucleation)', () => {
    const slow = new GrainSimulation(config());
    const fast = new GrainSimulation(config());
    run(slow, 200, 0.5, 1e-7);
    run(fast, 200, 0.5, 1e-6);
    expect(fast.stats().meanDiameterM).toBeGreaterThan(slow.stats().meanDiameterM);
  });

  it('more nucleation gives finer grains (same growth)', () => {
    const few = new GrainSimulation(config({ nucleationPerM3S: 1e11 }));
    const many = new GrainSimulation(config({ nucleationPerM3S: 1e13 }));
    run(few, 200, 0.5, 1e-6);
    run(many, 200, 0.5, 1e-6);
    expect(many.stats().meanDiameterM).toBeLessThan(few.stats().meanDiameterM);
    expect(many.grainCount).toBeGreaterThan(few.grainCount);
  });
});
