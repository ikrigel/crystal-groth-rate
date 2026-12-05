/**
 * Quick reference for the script language, shown beside the script editor.
 * Static content, so it renders without JavaScript.
 */
export function ScriptHelp() {
  return (
    <details className="rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
      <summary className="cursor-pointer font-medium">Script reference</summary>
      <div className="mt-2 flex flex-col gap-2 text-slate-600 dark:text-slate-300">
        <p>One statement per line (or separate with <code dir="ltr">;</code>). Comments start with <code dir="ltr">#</code>.</p>
        <pre dir="ltr" className="overflow-x-auto rounded bg-slate-100 p-2 font-mono text-xs dark:bg-slate-900">{`let n = 0
for i = 1 to 10 step 2
  n = n + i
end for
if n > 20 then
  print "big", n
elseif n == 0 then
  print "zero"
else
  print "small"
end if
while n > 5
  n = n / 2
end while
do
  n = n + 1
loop while n < 3
select case n
  case 1, 2
    print "low"
  default
    print "other"
end select
return n`}</pre>
        <p>Also: <code dir="ltr">print</code> (numbers and <code dir="ltr">&quot;text&quot;</code>), <code dir="ltr">break</code>, <code dir="ltr">return</code>, <code dir="ltr">and / or / not</code>, comparisons <code dir="ltr">== != &lt; &lt;= &gt; &gt;=</code>.</p>
        <p>Functions and constants are the same as in formulas. Parameters are starting variables. Runs stop after 100,000 steps, 10,000 iterations per loop, or 2 seconds.</p>
      </div>
    </details>
  );
}
