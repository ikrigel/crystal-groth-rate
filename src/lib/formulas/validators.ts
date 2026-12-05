/**
 * Input rules for formulas and scripts (Zod). Used by the API routes and the
 * server actions, so every write is checked the same way.
 *
 * `kind` picks the checker: a formula must parse and use only declared
 * parameters; a script must parse as a script (its names are checked at run
 * time, since a script may create its own variables).
 */
import { z } from 'zod';
import { checkFormula, formulaVariables, MAX_SOURCE_LENGTH } from '@/lib/expr';
import { checkScript, MAX_SCRIPT_LENGTH } from '@/lib/script';
import type { FormulaParam } from './types';

/** Parameter names: a letter or `_`, then letters, digits or `_`, up to 32 characters. */
export const PARAM_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]{0,31}$/;

/** The two kinds of saved work. */
export const KINDS = ['formula', 'script'] as const;

/** Zod schema for one parameter. */
export const paramSchema = z.object({
  name: z.string().regex(PARAM_NAME_RE, 'Parameter names use letters, digits and _, and start with a letter'),
  value: z.number().finite(),
  unit: z.string().trim().max(32).default(''),
  description: z.string().trim().max(300).default(''),
});

/**
 * Zod schema for a formula or script. The refinement checks the text with the
 * checker for its kind, that parameter names are unique, and reports errors
 * on the offending field.
 */
export const formulaInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(120, 'Name must be at most 120 characters'),
    kind: z.enum(KINDS).default('formula'),
    expression: z
      .string()
      .trim()
      .min(1, 'The formula is required')
      .max(MAX_SCRIPT_LENGTH, `The text must be at most ${MAX_SCRIPT_LENGTH} characters`),
    notes: z.string().max(20000, 'Notes must be at most 20000 characters').default(''),
    params: z.array(paramSchema).max(50, 'At most 50 parameters').default([]),
  })
  .superRefine((f, ctx) => {
    const names = f.params.map((p) => p.name);
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Parameter names must be unique', path: ['params'] });
    }
    if (f.kind === 'script') {
      const problem = checkScript(f.expression);
      if (problem) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Line ${problem.line}: ${problem.message}`, path: ['expression'] });
      }
      return;
    }
    if (f.expression.length > MAX_SOURCE_LENGTH) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `The formula must be at most ${MAX_SOURCE_LENGTH} characters`, path: ['expression'] });
      return;
    }
    const problem = checkFormula(f.expression, names);
    if (problem) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: problem.message, path: ['expression'] });
    }
  });

/** Validated formula or script data, as accepted by the service layer. */
export type FormulaInput = z.infer<typeof formulaInputSchema>;

/**
 * Builds starting parameters for a new formula: one entry (value 1) for each
 * free name in the expression. Returns [] when the expression does not parse,
 * and the validator then reports the error.
 *
 * @param expression formula text
 * @returns parameters to pre-fill in the editor
 */
export function paramsFromExpression(expression: string): FormulaParam[] {
  try {
    return formulaVariables(expression).map((name) => ({ name, value: 1, unit: '', description: '' }));
  } catch {
    return [];
  }
}
