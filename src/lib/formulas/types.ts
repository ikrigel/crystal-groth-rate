/**
 * Shared formula types. Kept free of database and server imports so both the
 * schema and client components can use them.
 */

/** One named parameter with its value, unit and description. */
export interface FormulaParam {
  /** Identifier used in the expression, e.g. `G` or `t_0`. */
  name: string;
  /** Numeric value used when evaluating the formula. */
  value: number;
  /** Optional unit label, e.g. `m/s`. Display only. */
  unit: string;
  /** Optional free-text description. */
  description: string;
}
