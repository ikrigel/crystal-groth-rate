/**
 * Parses pasted or typed measurement data: one point per line, as "x, y"
 * (comma, tab, semicolon or spaces). A header line, blank lines and lines
 * starting with "#" are skipped. Problems are reported with line numbers so
 * the researcher can fix them in place.
 */
import type { DataPoint } from './forms';

/** Most points accepted in one data set. */
export const MAX_POINTS = 500;

/** Result of parsing: the good points and the problems found. */
export interface ParseResult {
  points: DataPoint[];
  errors: string[];
}

/**
 * Parses data text.
 *
 * @param text the pasted table
 * @returns valid points and a message per bad line
 */
export function parseDataText(text: string): ParseResult {
  const points: DataPoint[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r?\n/);
  let seenData = false;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const parts = line.split(/[,;\t ]+/).filter((p) => p !== '');
    const nums = parts.slice(0, 2).map(Number);
    const isNumeric = parts.length >= 2 && nums.every((n) => Number.isFinite(n));
    if (!isNumeric) {
      // A non-numeric first line is treated as a header; anything later is an error.
      if (!seenData && i === lines.findIndex((l) => l.trim() !== '')) return;
      errors.push(`Line ${i + 1}: expected two numbers, got "${line}"`);
      return;
    }
    if (parts.length > 2) errors.push(`Line ${i + 1}: extra values ignored`);
    if (points.length >= MAX_POINTS) {
      errors.push(`Only the first ${MAX_POINTS} points are used`);
      return;
    }
    points.push({ x: nums[0], y: nums[1] });
    seenData = true;
  });
  return { points, errors };
}
