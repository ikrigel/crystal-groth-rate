import { APP_NAME, APP_VERSION } from '@/lib/version';
import { SignInButton } from '@/components/AuthButtons';
import { finalGrainSizeContinuous, timeToFractionContinuous } from '@/lib/physics/jmak';
import { SEMINAR_GRAIN_ARRHENIUS, SEMINAR_PHASES, SEMINAR_TIO2_GRAIN_NM } from '@/lib/physics/presets';

/**
 * Landing page (placeholder). Shows the product summary, the version, and
 * sample numbers computed live by the physics library so the deployment
 * exercises the model code. Google sign-in arrives in milestone 2.
 */
export default function HomePage() {
  // Example conditions: nucleation I = 1e12 m⁻³s⁻¹, growth G = 1e-6 m/s.
  const sampleI = 1e12;
  const sampleG = 1e-6;
  const grainUm = finalGrainSizeContinuous(sampleI, sampleG) * 1e6;
  const t99 = timeToFractionContinuous(sampleI, sampleG, 0.99);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 p-8">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-indigo-600">Version {APP_VERSION}</p>
        <h1 className="text-3xl font-semibold">{APP_NAME}</h1>
        <p className="text-slate-600 dark:text-slate-300">
          Build crystal-growth formulas, write multi-step scripts, run visual
          nucleation and grain-growth simulations, and share your work with other
          researchers. Placeholder page: the full app is under construction.
        </p>
        <div>
          <SignInButton label="Sign in with Google" />
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Sample model output</h2>
        <p className="text-slate-600 dark:text-slate-300">
          With nucleation I = 10¹² m⁻³s⁻¹ and growth G = 1 µm/s, the JMAK model gives
          a final grain size of about <strong>{grainUm.toFixed(1)} µm</strong>, and
          the volume is 99% transformed after <strong>{t99.toFixed(2)} s</strong>.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Seminar reference: TiO₂–NiO phases</h2>
        <div className="overflow-x-auto"><table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-slate-300 dark:border-slate-700">
              <th className="py-2">Symbol</th>
              <th className="py-2">Phase</th>
              <th className="py-2">Formula</th>
              <th className="py-2">Grain size regime</th>
            </tr>
          </thead>
          <tbody>
            {SEMINAR_PHASES.map((p) => (
              <tr key={p.symbol} className="border-b border-slate-200 dark:border-slate-800">
                <td className="py-2">{p.symbol}</td>
                <td className="py-2">{p.name}</td>
                <td className="py-2">{p.formula}</td>
                <td className="py-2">{p.grain}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Seminar reference: TiO₂ grain size vs firing temperature</h2>
        <ul className="list-disc pl-6 text-slate-600 dark:text-slate-300">
          {Object.entries(SEMINAR_TIO2_GRAIN_NM).map(([temp, nm]) => (
            <li key={temp}>
              {temp} °C: about {nm} nm
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-500">
          Arrhenius fit for 80 mol% NiO: A₀ = {SEMINAR_GRAIN_ARRHENIUS.a0Nm} nm,
          Q = {SEMINAR_GRAIN_ARRHENIUS.qCalPerMol} cal/mol (R² = {SEMINAR_GRAIN_ARRHENIUS.r2}).
        </p>
      </section>

      <footer className="border-t border-slate-200 pt-4 text-sm text-slate-500 dark:border-slate-800">
        {APP_NAME} · v{APP_VERSION}
      </footer>
    </main>
  );
}
