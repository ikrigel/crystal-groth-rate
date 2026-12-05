/**
 * Environment variable access with clear errors.
 *
 * Values are read at call time, not at import time, so the build does not
 * fail when secrets are absent (for example, on a fresh clone).
 */

/**
 * Reads a required environment variable.
 *
 * @param name variable name, e.g. `DATABASE_URL`
 * @returns the trimmed value
 * @throws Error if the variable is unset, empty, or still a `REPLACE_ME` placeholder
 */
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value || value.startsWith('REPLACE_ME')) {
    throw new Error(`Missing ${name}. Set it in .env.local (local) or Vercel environment variables.`);
  }
  return value;
}

/**
 * Parses `ADMIN_EMAILS` (comma-separated) into lower-cased addresses.
 * Users whose Google email appears here receive the `admin` role on sign-in.
 *
 * @returns list of lower-cased admin email addresses (may be empty)
 */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
