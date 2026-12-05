# CLAUDE.md — Crystal Growth Rate Lab

Project memory for Claude Code: architecture, decisions, progress and changelog.
Keep this file current at every milestone.

## Current version

**1.5.0** (see [Changelog](#changelog)). Version lives in `src/lib/version.ts` and is shown in the header, footer, About and Help pages.

### Versioning rules
- `PATCH` (1.0.x): bug fixes, copy, styling, tests only.
- `MINOR` (1.x.0): new user-visible feature (e.g. script engine, export formats).
- `MAJOR` (x.0.0): breaking change to data or bundle format that older versions cannot read.
- Bump `version.ts` and `package.json` together, then add a changelog entry here.

## Purpose

Researchers (and the administrator) build mathematical models of crystal growth:
- formulas with live evaluation and saved, named, editable versions;
- multi-step scripts with `if/else`, `for`/`do`, `switch`/`select case`, guarded against runaway loops;
- a visual nucleation/grain-growth simulation with video export;
- sharing, export and import between researchers;
- export of models to Fortran, C, C++, C#, Java, JavaScript/TypeScript, Python, MATLAB, and an LLM prompt;
- report export of formulas, scripts, notes and pictures to PDF, DOCX, XLSX and CSV;
- **empirical model building**: turning researchers' measured results (data points from papers, lab runs, or pasted tables) into candidate formulas, with fit quality shown, and an AI assistant plus an automatic math helper to suggest and check them (see [Empirical models and assistants](#empirical-models-and-assistants--planned)).

The seminar source is `Lior_H_Seminar_presentation_RR.pdf` (sol-gel TiO₂–NiO, 200–1300 °C). Its numbers live in `src/lib/physics/presets.ts`.

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 App Router, TypeScript (strict), Tailwind CSS v4 |
| Database | Neon Postgres via `@neondatabase/serverless` + Drizzle ORM (planned, milestone 2) |
| Auth | Auth.js v5 (`next-auth@beta`), Google provider, JWT sessions (planned, milestone 2) |
| Validation | Zod |
| Tests | Vitest (`tests/`), CI on Linux |
| Lint | ESLint flat config (`eslint.config.mjs`) |
| Deploy | Vercel (GitHub-connected). CI in `.github/workflows/ci.yml` |

## Architecture

```
src/
  app/                      App Router pages and API routes (each file ≤ 250 lines)
    layout.tsx, page.tsx    Root layout and landing page
    globals.css             Tailwind entry and base colours
  lib/
    version.ts              APP_VERSION, APP_NAME, BUNDLE_SCHEMA_VERSION
    physics/                Pure physics models (no React, no I/O)
      constants.ts          kB (J and eV), R (J and cal), CU_KA wavelength
      excitation.ts         Boltzmann factor, Arrhenius rates, excited fraction, barrier lowering
      nucleation.ts         Classical nucleation: ΔG_v, r*, ΔG*, I(T)
      growth.ts             Linear growth G(T) and the seminar's Arrhenius form
      jmak.ts               JMAK/Avrami X(t), time to 99%, final grain size
      grain.ts              Λ = a/v, phase energies, critical diameter d_c
      scherrer.ts           L = Kλ/(β cosθ) from XRD FWHM
      presets.ts            Seminar data: Arrhenius fit, phase table, transitions
scripts/
  check-line-count.mjs      Fails if any src/ file exceeds 250 lines
tests/
  physics.test.ts           Physics invariants and seminar checks
.github/workflows/ci.yml    lint, typecheck, line-count, test, build
```

Planned modules (see the approved plan): `src/auth.ts`, `src/middleware.ts`, `src/db/`, `src/lib/rbac.ts`, `src/lib/script/` (tokenizer, parser, AST, evaluator, guards), `src/lib/simulation/`, `src/lib/exporters/`, `src/lib/reports/`, `src/lib/bundle.ts`, and the matching components.

## Code rules

1. **Size:** no file under `src/` may exceed **250 lines**. Enforced by `npm run check:lines` and CI. Split complex UI, simulation, script and exporter code into modules.
2. **Documentation:** TSDoc on every exported function, module, API handler, AST node, stepper and exporter. Explain non-obvious physics formulas, loop/step guardrails, role checks and version bumps with inline comments.
3. **Units:** temperatures in K, thermal energies in J or eV (named explicitly), molar energies in J/mol, lengths in m (grain sizes displayed in nm).
4. **Responsive UI:** mobile-first Tailwind breakpoints (sm 640, md 768, lg 1024, xl 1280, 2xl 1536). Verify at 360, 390, 768, 1024, 1280 and 1920 px with no horizontal page scroll. Tables scroll inside `overflow-x-auto`; touch targets ≥ 44 px; logical CSS properties so Hebrew and Arabic mirror; dark mode at every size. Playwright checks each key page at each width.

## Role model (RBAC) — planned milestone 2

| Role | Can |
|---|---|
| `admin` (Igal Krigel, via `ADMIN_EMAILS`) | Everything: manage users and roles, view and manage all formulas and shares, see system and version status |
| `researcher` | Create, edit, rename, save and delete their own formulas, scripts, notes and pictures; share with other researchers; export to any format; import shared or exported work |

- Sharing is either `view` (read-only) or `copy`. Imported work becomes a new row owned by the importer. `originalOwnerId` and `importedFrom` record provenance and ownership is never overwritten.
- Every API route calls `authorize(user, action, resource)` from `src/lib/rbac.ts` and validates input with Zod.

## Database schema — planned

- `users(id, email unique, name, image, role enum[admin,researcher], createdAt)`
- Auth.js tables: `accounts`, `sessions`, `verification_tokens` (Drizzle adapter)
- `formulas(id, ownerId→users, name, kind enum[formula,script], source text, params jsonb, notes text, version int, originalOwnerId, importedFrom, createdAt, updatedAt)`
- `formula_shares(formulaId, sharedWithUserId, permission enum[view,copy], createdAt)`
- `attachments(id, formulaId, kind enum[snapshot,upload], name, mime, dataUrl or blobUrl, createdAt)`

Migrations are generated with `npm run db:generate` and applied with `npm run db:migrate`.

## Empirical models and assistants — planned

Researchers often hold measured results (for example grain size against firing temperature, or JMAK fits from XRD) but no formula. The app should help them go from data to a formula they can save, script and export.

**Requirement (recorded 2026-12-05):**
1. **Formulas from empirical results.** A researcher enters or imports data points (tables, CSV, or values from a paper) with units and a source note. The app proposes candidate forms (power law, Arrhenius `A·exp(−B/T)`, linear and quadratic in log space, JMAK-style `1−exp(−k·tⁿ)`), fits the parameters, and reports R², residuals and parameter uncertainty. The chosen fit is saved as a formula with its source data and notes, so the provenance stays with the model.
2. **Auto math helper (deterministic, no AI).** Fitting, unit checks (does the formula's dimension match the output unit?), range warnings (fit used outside the measured T or t range), and a check that parameters are physically plausible (for example activation energies positive). These run in the browser or on the server with no external service.
3. **AI assistant (optional, needs a decision).** Natural-language help: explain a formula, suggest a model form for a described experiment, draft a script or a notes section. Open decisions before building: which provider and model (Claude API via a server-side key); whether user data leaves the server (default: only the text the researcher sends, never other users' work); cost limits per user; the admin switches it on or off; and every AI suggestion is shown as a draft that the researcher must accept.

**Principles:** no AI output is saved as a model without the researcher accepting it; fits and checks are reproducible (same data gives the same parameters); the source of every empirical number is kept with it.

**Planned milestones:** 12 Empirical fitting and auto math helper (data entry, fit forms, R²/residuals, unit and range checks); 13 AI assistant (after the decisions above are made).

## Physics and math notes

Units follow the convention above. The seminar was used for context and for presets. The standard models are textbook classical nucleation theory and JMAK kinetics.

**Atomic excitation.** A surface process has rate `k = ν·exp(−E_a/k_B T)`, with ν ≈ 10¹³ s⁻¹. An external excitation `E_exc` lowers the effective barrier to `E_eff = E_a − η·E_exc` (η ∈ [0,1], clamped at 0). For a two-level system the excited fraction is `f = e^{−ΔE/kT}/(1+e^{−ΔE/kT})`.

**Nucleation.** `ΔG_v = ΔH_m·(T_m−T)/T_m` (driving force, negative below T_m). `r* = −2γ/ΔG_v`, `ΔG* = 16πγ³/(3ΔG_v²)`, and `I(T) = I₀·exp(−(ΔG*+E_d)/k_B T)`.

**Growth.** `G(T) = G₀·exp(−Q/RT)·(1−exp(−ΔG_m/RT))`, where `ΔG_m` is molar. This has a maximum below T_m, so fast growth at intermediate T gives coarse grains. The seminar's Arrhenius fit is `y = 410.69·exp(−2.4005·1000/T) nm`, which gives `Q = 2400.5·R ≈ 4770 cal/mol` (slide: 4765).

**Impingement (JMAK/Avrami).** Continuous nucleation: `X = 1−exp(−(π/3)·I·G³·t⁴)`. Site saturation with density N: `X = 1−exp(−(4π/3)·N·G³·t³)`. Full impingement stops growth ("longer time will not form larger crystals", seminar step 3).

**Final grain size (correction to the approved plan).** The plan's expression `2·(3/(π·I·G))^(1/4)` is not dimensionally consistent. The correct scale is:
- continuous nucleation: `d = (3·G/(π·I))^(1/4)` (G/I has units m⁴);
- site saturation: `d = (6/(π·N))^(1/3)` (volume-equivalent sphere).

Fast growth gives coarse grains, and more nucleation gives fine grains. Both are checked in `tests/physics.test.ts`.

**Grain thermodynamics.** `Λ = a/v = 6/d` for a sphere. `G = E_b + Λ·E_s`. The critical diameter for phases A and B is `d_c = 6·(E_bB−E_bA)/(E_sA−E_sB)`. Small grains favour the low-surface-energy phase (anatase), and large grains favour the bulk-stable phase (rutile). Non-uniform sizes give gradual transitions (seminar summary point 4).

**Scherrer.** `L = Kλ/(β cosθ)`, with β and θ in radians, K ≈ 0.9, λ(Cu Kα) = 0.15406 nm. Valid below ~100 nm.

## Environment and tooling notes

- Vitest runs locally on this Windows machine as of 2026-12-05 (`npx vitest run`, v3.2.7). Earlier, Application Control blocked Rollup and a `node:test` shim was used; that is no longer needed.
- `npx next build`, `tsc`, ESLint and Vitest all pass locally.
- Secrets live in `.env.local` and Vercel project settings. `.env.example` lists the keys.

## Environment setup

Full step-by-step guide: [docs/SETUP.md](docs/SETUP.md).

1. **Neon:** create a project with two branches, `main` (production) and `dev` (development and preview). Copy the pooled `DATABASE_URL` for each.
2. **Google OAuth:** Google Cloud Console → APIs & Services → OAuth consent screen (External, add your email as a test user). Create an OAuth client (Web). Authorised redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<production-domain>/api/auth/callback/google`
   - a stable preview alias such as `https://<project>-git-dev-<team>.vercel.app/api/auth/callback/google`
3. **Environment variables** (`.env.example` lists them):
   - `DATABASE_URL`, `AUTH_SECRET` (`npx auth secret`), `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_TRUST_HOST=true`, `ADMIN_EMAILS`, `NEXT_PUBLIC_DONATION_URL`.
   - Development: `.env.local`, or `vercel env pull`.
   - Preview: Vercel → Settings → Environment Variables → scope *Preview*, using the Neon `dev` branch.
   - Production: scope *Production*, using the Neon `main` branch.
4. **Migrations:** run automatically in the Vercel build (`vercel.json`: `npm run db:migrate && npm run build`). Locally, run `node --env-file=.env.local node_modules/drizzle-kit/bin.cjs migrate`.
5. **Admin bootstrap:** the first Google sign-in whose email is in `ADMIN_EMAILS` becomes `admin`.

## Progress

| # | Milestone | Status |
|---|---|---|
| 1 | Scaffold (Next.js/TS/Tailwind, CI, version, line-count guard, CLAUDE.md) | Done |
| 2 | DB schema, Auth.js Google sign-in, proxy (route guard), RBAC, admin bootstrap | Code done; migration and live sign-in test pending |
| 2b | Onboarding tour (spotlight tasks), What's new, re-open from Help | Checklist and What's new done (1.4.0); spotlight overlay and Help link pending |
| 3 | Physics library + tests | Done (16 checks pass) |
| 4 | Formula builder: expression engine, CRUD API and pages, live results, parameters | Done (expression engine tested; live E2E pending) |
| 4b | Notes, attachments, inline editing | Not started |
| 5 | Script engine (parser, evaluator, guards) + editor | Done (24 engine and 3 preview checks; live E2E pending) |
| 6 | Simulation canvas, controls, WebM export | Done (engine: 9 checks; live browser check pending) |
| 7 | Share, bundle export/import, admin user management | Not started |
| 8 | Language exporters + tests | Not started |
| 8b | PDF / DOCX / XLSX / CSV report export | Not started |
| 9 | Help, About (developer card, links, donation), version display | Not started |
| 9b | Hebrew / English / Arabic UI and guide, RTL layout | Not started |
| 10 | README setup guide, final checks | Not started |
| 12 | Empirical fitting from researcher data, auto math helper (fit forms, R²/residuals, unit and range checks) | Done except unit dimension checks (1.5.0); live browser check pending |
| 13 | AI assistant (explain, suggest model forms, draft scripts; drafts only) | Not started, needs provider and privacy decisions |
| 11 | Test DB branch, Vitest suites, Playwright E2E, CI | Not started |

## Changelog

### 1.5.0 — milestone 12 (fit data)
- Fit page at /fit: paste or type x, y data (with names, units and source), see candidate forms ranked by R², checks, parameters with standard errors, residuals, and a predictor with extrapolation warnings.
- Save the chosen fit as a formula: the expression is evaluable, x is an input parameter, and the notes keep the source, units, R² and data.
- Seminar example loads TiO₂ grain size vs temperature (°C converted to K).
- Tests: fit math, parsing, saved-expression equivalence, notes and parameters (tests/fit.test.ts, tests/fit-parse.test.ts).
- Not yet: unit dimension checks; fits are linear-space or log-space least squares, not nonlinear optimisation.

### Earlier milestone 12 core
- src/lib/fit: least-squares line with standard errors; forms linear, power law, Arrhenius and exponential (fitted in log or transformed space, R² reported in original units).
- Auto math helper: fits every form, ranks by R², skips forms that cannot be fitted, and checks sample size, fit quality, parameter significance, positive activation energy, and extrapolation range. Deterministic, no AI.
- Tests: tests/fit.test.ts (10 checks).
- Not yet: data entry page, saving the fit as a formula with its source, unit checks. No version bump until the page exists.

### 1.4.0 — milestone 2b (guide)
- Getting-started checklist on the dashboard: create a formula, write a script, save a version (all detected from the user's data), and play the simulation (recorded when Play is first pressed).
- Hide and show the guide; choice saved per user.
- "What's new" card after an upgrade, from src/content/whatsNew.ts; acknowledged per version.
- Tables: user_progress (migration 0002), created by the Vercel build.
- API /api/tour (GET state, POST complete | dismiss | restore | seen) with Zod validation.
- Not yet: spotlight overlay on the real UI, and Hebrew/Arabic text (milestone 9b).
- Tests: tests/tour.test.ts (4 checks plus the notes check).

### 1.3.0 — milestone 6 (simulation)
- Grain-growth simulation page at /simulate (signed-in). Nuclei appear at random in untransformed material at areal rate I·h; each grain grows at speed G until it meets its neighbours. Grid 128 or 256 cells across 1 mm; film thickness 1 µm.
- Controls: log-scale sliders for I and G, playback speed, grid, seed; play, pause, reset.
- Live readouts: simulated time, transformed fraction, grain count, mean grain diameter, and the seminar-type 3D estimate for comparison (order of magnitude only).
- Video: records the canvas to WebM in the browser (MediaRecorder), with a download link. Nothing is uploaded.
- Engine in src/lib/simulation/ (seeded RNG, Poisson nucleation, disc growth, impingement); 9 invariant tests (fast growth gives coarser grains, more nucleation gives finer grains, a single grain grows as a disc).
- Not yet: excitation overlay and phase-colour switch at d_c; these need the excitation model wired in.

### 1.2.0 — milestone 5 (scripts)
- Script editor: scripts live in the formulas table (kind = script); live output and variables update as you type, under preview guardrails (20k steps, 2k iterations per loop, 250 ms).
- Create form offers Formula or Script; saved kind is fixed after creation.
- Validation checks scripts with the script parser (errors show the line number).
- Script engine in src/lib/script/: tokenizer, cursor, expression and statement parsers, interpreter, guardrails (steps, time, per-loop iterations, output cap), public runScript/checkScript.
- Language: let / assignment, print, if-elseif-else, for ... to ... step, while, do ... loop while, switch / select case with multi-value cases and default, break, return, comments (#), ";" as line break.
- Tests: tests/script.test.ts (24 checks), covering precedence, control flow, guardrail trips, and error line numbers.
- No version bump yet: the engine has no user-facing screen. The bump to 1.2.0 comes with the editor.

### 1.1.0 — milestones 2 and 4
- Formula builder: safe expression engine (no eval; parser, evaluator, guardrails) in src/lib/expr/.
- formulas table (owner, parameters as jsonb, notes, version, provenance columns); migration 0001.
- Create, list, edit, rename, save (version +1) and delete formulas; administrators see all formulas.
- Live results while editing, parameter table, formula reference card.
- API routes /api/formulas and /api/formulas/[id] with Zod validation and 401/403/404 responses.
- Signed-in layout with responsive header (inline links from md, menu on phones) and version footer.
- Tests: expression engine (10), formula input rules.
- Sign-in and roles (milestone 2): Drizzle users/accounts/sessions tables; Auth.js v5 with Google and the Drizzle adapter; JWT sessions carry id, role and locale; admin bootstrap from ADMIN_EMAILS; RBAC matrix with tests; /dashboard and /admin; route guard in src/proxy.ts (Next 16).

- Drizzle schema: users (role, locale), accounts, sessions, verification_tokens; first migration in drizzle/.
- Auth.js v5 with Google provider and Drizzle adapter; JWT sessions carry id, role and locale.
- Admin bootstrap: emails in ADMIN_EMAILS become admin on sign-in.
- RBAC matrix in src/lib/rbac.ts with tests; /dashboard and /admin pages; route guard in src/proxy.ts (Next 16).

### 1.0.0 — 2026-12-03
- Scaffold: Next.js 16 App Router, TypeScript strict, Tailwind v4, landing page showing the version.
- `src/lib/version.ts` as single source of version and bundle schema version.
- Physics library (`src/lib/physics/`): excitation, nucleation, growth, JMAK, grain thermodynamics, Scherrer, seminar presets.
- `tests/physics.test.ts`: 16 checks covering physical invariants and seminar values.
- `scripts/check-line-count.mjs` and CI workflow (lint, typecheck, line count, tests, build).
- `.env.example`, `.gitignore`, ESLint flat config.
