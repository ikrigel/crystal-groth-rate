/**
 * Quick reference shown beside the editor: operators, functions and constants.
 * Static content, so it renders without JavaScript.
 */
export function FormulaHelp() {
  return (
    <details className="rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
      <summary className="cursor-pointer font-medium">Formula reference</summary>
      <div className="mt-2 flex flex-col gap-2 text-slate-600 dark:text-slate-300">
        <p>Operators: <code dir="ltr">+ - * / ^</code> (power is right-associative; <code dir="ltr">-2^2 = -4</code>).</p>
        <p>Functions: <code dir="ltr">exp, ln, log10, sqrt, abs, pow(a,b), min(…), max(…)</code>.</p>
        <p>Constants: <code dir="ltr">pi, e, kB</code> (Boltzmann, J/K), <code dir="ltr">R</code> (gas, J/(mol·K)).</p>
        <p>Scientific notation works: <code dir="ltr">1e-6</code>. Every other name must be a parameter.</p>
      </div>
    </details>
  );
}
