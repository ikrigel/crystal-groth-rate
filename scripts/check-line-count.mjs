#!/usr/bin/env node
/**
 * Enforces the project's strict file-size rule: no source file under `src/`
 * may exceed MAX_LINES lines. Run locally with `npm run check:lines` and in CI.
 *
 * Exits with code 1 and lists offending files if any file is too long.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_LINES = 250;
const root = fileURLToPath(new URL('../src', import.meta.url));
const EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

/**
 * Recursively collects source files below `dir`.
 * @param {string} dir absolute directory to walk
 * @returns {string[]} absolute file paths
 */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return EXTENSIONS.has(extname(full)) ? [full] : [];
  });
}

const offenders = walk(root)
  .map((file) => ({ file, lines: readFileSync(file, 'utf8').split('\n').length }))
  .filter((entry) => entry.lines > MAX_LINES);

if (offenders.length > 0) {
  console.error(`Files over ${MAX_LINES} lines:`);
  for (const { file, lines } of offenders) {
    console.error(`  ${relative(process.cwd(), file)}: ${lines}`);
  }
  process.exit(1);
}
console.log(`OK: all files under src/ are <= ${MAX_LINES} lines.`);
