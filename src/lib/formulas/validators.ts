/**
 * Input rules for formulas (Zod). Used by the API routes and the server
 * actions, so every write is checked the same way.
 */
import { z } from 'zod';
import { checkFormula, formulaVariables, MAX_SOURCE_LENGTH } from '@/lib/expr';
import type { FormulaParam } from './types';

/** Parameter names: a letter or `_`, then letters, digits or `_`, up to 32 characters. */
export const PARAM_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]{0,31}$/;

/** Zod schema for one parameter. */
export const paramSchema = z.object({
  name: z.string().regex(PARAM_NAME_RE, 'Parameter names use letters, digits and _, and start with a letter'),
  value: z.number().finite(),
  unit: z.string().trim().max(32).default(''),
  description: z.string().trim().max(300).default(''),
});

/**
 * Zod schema for a full formula. The refinement checks that the expression
 * parses, that every name is a declared parameter, and that parameter names
 * are unique. Errors point at the offending field.
 */
export const formulaInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(120, 'Name must be at most 120 characters'),
    expression: z
      .string()
      .trim()
      .min(1, 'The formula is required')
      .max(MAX_SOURCE_LENGTH, `The formula must be at most ${MAX_SOURCE_LENGTH} characters`),
    notes: z.string().max(20000, 'Notes must be at most 20000 characters').default(''),
    params: z.array(paramSchema).max(50, 'At most 50 parameters').default([]),
  })
  .superRefine((f, ctx) => {
    const names = f.params.map((p) => p.name);
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Parameter names must be unique', path: ['params'] });
    }
    const problem = checkFormula(f.expression, names);
    if (problem) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: problem.message, path: ['expression'] });
    }
  });

/** Validated formula data, as accepted by the service layer. */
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
