/**
 * Application version information.
 *
 * The version is the single source of truth for the UI (header, footer,
 * About and Help pages) and for `/api/version`. Bump it per the rules in
 * CLAUDE.md: PATCH for fixes, MINOR for features, MAJOR for breaking changes
 * (e.g. bundle schema changes that old clients cannot read).
 */

/** Semantic version of the application, `MAJOR.MINOR.PATCH`. */
export const APP_VERSION = '1.0.0';

/** Human-readable application name shown in the header and page titles. */
export const APP_NAME = 'Crystal Growth Rate Lab';

/**
 * Version of the exported bundle format (`.cgr.json`). Bumped independently
 * of the app so older bundles can still be read by newer versions.
 */
export const BUNDLE_SCHEMA_VERSION = 1;
