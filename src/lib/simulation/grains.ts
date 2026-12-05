/**
 * Two-dimensional nucleation and grain-growth simulation (a thin film slice).
 *
 * Model:
 * - Nuclei appear at random points of untransformed material. The expected
 *   number per step is I₂ᴅ · A_untransformed · dt, where I₂ᴅ = I · h is the
 *   areal nucleation rate (I: volumetric, m⁻³s⁻¹; h: film thickness, m).
 * - Each grain grows as a disc at constant speed G (m/s) and stops where it
 *   meets another grain. A cell belongs to whichever grain reaches it first.
 *
 * Grid: `gridSize`² cells covering `lengthM` metres per side, so one cell is
 * L/N. Grain sizes are measured from the cell count, so they are accurate to
 * about one cell. Grains are processed in creation order within a step, so
 * simultaneous impingement is resolved in that order.
 */
import { mulberry32, poisson, type Rng } from './rng';

/** Configuration of one simulation. SI units throughout. */
export interface SimConfig {
  /** Cells per side. */
  gridSize: number;
  /** Side length of the square domain, m. */
  lengthM: number;
  /** Volumetric nucleation rate I, m⁻³s⁻¹. */
  nucleationPerM3S: number;
  /** Film thickness h, m, used to convert I to an areal rate. */
  thicknessM: number;
  /** Random seed for nucleation sites. */
  seed: number;
}

/** Measured state of the simulation. */
export interface SimStats {
  /** Simulated time, s. */
  timeS: number;
  /** Number of nuclei created so far. */
  grainCount: number;
  /** Fraction of the domain transformed, 0…1. */
  transformed: number;
  /** Mean equivalent-circle diameter of grains, m (0 when none). */
  meanDiameterM: number;
}

/** Cell coordinates of a grain centre plus its radius in cells. */
interface Grain {
  cx: number;
  cy: number;
  rCells: number;
}

/** Marker for an untransformed cell. */
const EMPTY = -1;

/** Simulated nucleation and growth on a square grid. */
export class GrainSimulation {
  /** Owner grain index per cell (row-major), or -1 when untransformed. */
  readonly owner: Int32Array;
  /** Side length of one cell, m. */
  readonly cellM: number;
  private readonly grains: Grain[] = [];
  private readonly rng: Rng;
  private readonly arealRate: number;
  private transformedCells = 0;
  private timeS = 0;

  /** @param cfg simulation configuration; the grid starts untransformed */
  constructor(private readonly cfg: SimConfig) {
    if (cfg.gridSize < 2 || cfg.lengthM <= 0) throw new Error('Invalid simulation size');
    this.owner = new Int32Array(cfg.gridSize * cfg.gridSize).fill(EMPTY);
    this.cellM = cfg.lengthM / cfg.gridSize;
    this.arealRate = cfg.nucleationPerM3S * cfg.thicknessM;
    this.rng = mulberry32(cfg.seed);
  }

  /** Cells per side of the grid. */
  get size(): number {
    return this.cfg.gridSize;
  }

  /** Current simulated time, s. */
  get time(): number {
    return this.timeS;
  }

  /**
   * Advances the simulation by one step: nucleation first, then growth.
   *
   * @param dtS step length, s
   * @param growthMPerS growth speed for this step, m/s (may vary with temperature)
   */
  step(dtS: number, growthMPerS: number): void {
    this.nucleate(dtS);
    this.grow(growthMPerS * dtS);
    this.timeS += dtS;
  }

  /**
   * Places a grain at a cell (used for nucleation and for tests).
   * Does nothing if the cell is already transformed.
   *
   * @param x column index
   * @param y row index
   * @returns true if a grain was created
   */
  seedGrain(x: number, y: number): boolean {
    const idx = y * this.cfg.gridSize + x;
    if (this.owner[idx] !== EMPTY) return false;
    this.owner[idx] = this.grains.length;
    this.grains.push({ cx: x + 0.5, cy: y + 0.5, rCells: 0 });
    this.transformedCells++;
    return true;
  }

  /** Samples new nuclei for the untransformed area and places them. */
  private nucleate(dtS: number): void {
    const n = this.cfg.gridSize;
    const untransformedM2 = (n * n - this.transformedCells) * this.cellM * this.cellM;
    const count = poisson(this.arealRate * untransformedM2 * dtS, this.rng);
    for (let k = 0; k < count; k++) {
      // Try a few random cells; skip if all hit transformed material.
      for (let attempt = 0; attempt < 20; attempt++) {
        const idx = Math.floor(this.rng() * n * n);
        if (this.seedGrain(idx % n, Math.floor(idx / n))) break;
      }
    }
  }

  /**
   * Grows every grain by `drCellsM` metres in radius, claiming unclaimed cells
   * in the new ring. Each cell is visited only inside the grain's bounding box.
   */
  private grow(drM: number): void {
    if (drM <= 0) return;
    const n = this.cfg.gridSize;
    for (let g = 0; g < this.grains.length; g++) {
      const grain = this.grains[g];
      const rOld = grain.rCells;
      const rNew = rOld + drM / this.cellM;
      grain.rCells = rNew;
      const x0 = Math.max(0, Math.floor(grain.cx - rNew - 1));
      const x1 = Math.min(n - 1, Math.ceil(grain.cx + rNew + 1));
      const y0 = Math.max(0, Math.floor(grain.cy - rNew - 1));
      const y1 = Math.min(n - 1, Math.ceil(grain.cy + rNew + 1));
      const rNew2 = rNew * rNew;
      const rOld2 = rOld * rOld;
      for (let y = y0; y <= y1; y++) {
        const dy = y + 0.5 - grain.cy;
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - grain.cx;
          const d2 = dx * dx + dy * dy;
          // Cells inside the old radius were claimed in an earlier step.
          if (d2 > rNew2 || d2 <= rOld2) continue;
          const idx = y * n + x;
          if (this.owner[idx] === EMPTY) {
            this.owner[idx] = g;
            this.transformedCells++;
          }
        }
      }
    }
  }

  /** Fraction of the domain transformed so far. */
  get transformed(): number {
    return this.transformedCells / this.owner.length;
  }

  /** Number of grains (nuclei) created so far. */
  get grainCount(): number {
    return this.grains.length;
  }

  /**
   * Measures the current state. Grains are sized by their cell count; a grain
   * cut by the domain edge is counted with the cells it has.
   */
  stats(): SimStats {
    const counts = new Int32Array(this.grains.length);
    for (let i = 0; i < this.owner.length; i++) {
      const g = this.owner[i];
      if (g !== EMPTY) counts[g]++;
    }
    let sum = 0;
    let n = 0;
    for (const c of counts) {
      if (c === 0) continue;
      sum += 2 * Math.sqrt((c * this.cellM * this.cellM) / Math.PI);
      n++;
    }
    return {
      timeS: this.timeS,
      grainCount: this.grains.length,
      transformed: this.transformed,
      meanDiameterM: n > 0 ? sum / n : 0,
    };
  }
}
