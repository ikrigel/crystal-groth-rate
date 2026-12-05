# Setup guide — database, local and production environments, Google sign-in

Owner/administrator: **ikrigel@gmail.com** (Igal Krigel). This account gets the `admin` role on first sign-in because it is listed in `ADMIN_EMAILS`.

Never paste real secrets into chat, issues, commits or this file. Put them only in `.env.local` (ignored by git) and in Vercel's environment variable settings.

---

## 1. Neon Postgres (database)

1. Go to https://console.neon.tech and sign in with your GitHub or Google account.
2. **Create project** → name `crystal-growth-rate`, region closest to you (e.g. Frankfurt or Virginia).
3. Neon creates a `main` branch. Use it for **production**.
4. Create two more branches (sidebar → Branches → New branch), each from `main`:
   - `dev` — local development and Vercel Preview deployments.
   - `test` — Playwright and Vitest only. Tests wipe it, so never store real data there.
5. For each branch, open **Connection details**, choose **Pooled connection**, and copy the string. It looks like:
   `postgresql://<user>:<password>@ep-xxxx-pooler.<region>.aws.neon.tech/neondb?sslmode=require`
6. Keep the three strings somewhere safe (a password manager). You will use:
   - `dev` string → `DATABASE_URL` in `.env.local`
   - `test` string → `TEST_DATABASE_URL` in `.env.local` and in GitHub secrets
   - `main` string → `DATABASE_URL` in Vercel Production

Migrations are applied with `npm run db:migrate` (available once milestone 2 is merged).

---

## 2. Google OAuth client (sign-in for users)

1. Go to https://console.cloud.google.com and sign in as ikrigel@gmail.com.
2. Create a project: top bar → project picker → **New project** → `crystal-growth-rate`.
3. **Google Auth Platform / OAuth consent screen**:
   - User type: **External**.
   - App name: `Crystal Growth Rate Lab`; support email and developer contact: ikrigel@gmail.com.
   - Scopes: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` (no sensitive scopes needed).
   - While the app is in **Testing** status, add every researcher's Google account under **Test users** (max 100). Publish the app to **In production** once you are ready for anyone with a Google account to sign in.
4. **Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - Authorised JavaScript origins:
     - `http://localhost:3000`
     - `https://<your-production-domain>` (add after the first deploy; Vercel shows it)
   - Authorised redirect URIs:
     - `http://localhost:3000/api/auth/callback/google`
     - `https://<your-production-domain>/api/auth/callback/google`
     - `https://<project>-git-dev-<your-vercel-team>.vercel.app/api/auth/callback/google` (the Preview alias for the `dev` branch; check the exact URL in Vercel → Deployments)
5. Copy the **Client ID** and **Client secret**. Use them as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

---

## 3. Generate the Auth.js secret

```bash
npx auth secret
```

Copy the value into `AUTH_SECRET`. Use a **different** value for production than for local development.

---

## 4. Local environment

1. Clone and install:
   ```bash
   git clone https://github.com/ikrigel/crystal-groth-rate.git
   cd crystal-groth-rate
   npm install
   ```
2. Create `.env.local` in the project root (copy `.env.example`):
   ```dotenv
   DATABASE_URL=<dev branch pooled string>
   TEST_DATABASE_URL=<test branch pooled string>
   AUTH_SECRET=<output of npx auth secret>
   AUTH_GOOGLE_ID=<client id>
   AUTH_GOOGLE_SECRET=<client secret>
   AUTH_TRUST_HOST=true
   ADMIN_EMAILS=ikrigel@gmail.com
   NEXT_PUBLIC_DONATION_URL=https://buymeacoffee.com/ikrigels
   ```
3. Apply the schema to the dev database (after milestone 2):
   ```bash
   npm run db:migrate
   ```
4. Start the app:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 and click **Sign in with Google** using ikrigel@gmail.com. The account becomes `admin`.

Checks before you commit:
```bash
npm run check:lines && npm run typecheck && npm run lint && npm test && npm run build
```

Playwright end-to-end tests (after milestone 11):
```bash
npx playwright install chromium
npm run test:e2e
```

---

## 5. Vercel (Preview and Production)

The repository is already connected to Vercel. `vercel.json` pins the Next.js framework.

1. Vercel dashboard → project **crystal-groth-rate** → **Settings → Environment Variables**. Add each variable with the right scope:

   | Variable | Production | Preview | Development |
   |---|---|---|---|
   | `DATABASE_URL` | `main` branch string | `dev` branch string | `dev` branch string |
   | `AUTH_SECRET` | new value (production only) | separate value | separate value |
   | `AUTH_GOOGLE_ID` | same client id | same | same |
   | `AUTH_GOOGLE_SECRET` | same secret | same | same |
   | `AUTH_TRUST_HOST` | `true` | `true` | `true` |
   | `ADMIN_EMAILS` | `ikrigel@gmail.com` | same | same |
   | `NEXT_PUBLIC_DONATION_URL` | `https://buymeacoffee.com/ikrigels` | same | same |

   Do **not** add `TEST_DATABASE_URL` or `E2E_TEST_MODE` to Vercel. The test-only sign-in must never be deployed.

2. After the first production deploy, copy the production domain and add it to the Google OAuth origins and redirect URIs (section 2, step 4).
3. Pull the Development variables to your machine if you prefer: `npx vercel env pull .env.local` (after `npx vercel link`).

---

## 6. GitHub Actions secrets (CI tests)

GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:

- `TEST_DATABASE_URL` — the `test` branch string.
- `AUTH_SECRET` — any long random value (CI only).
- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` — optional; E2E tests use the test-only sign-in instead of Google.

---

## 7. Checklist

- [ ] Neon project with `main`, `dev`, `test` branches
- [ ] Google OAuth client (Web) with local and production redirect URIs
- [ ] `.env.local` created locally (not committed)
- [ ] Vercel environment variables set for Production, Preview and Development
- [ ] `ADMIN_EMAILS=ikrigel@gmail.com` set everywhere
- [ ] GitHub secret `TEST_DATABASE_URL` set
- [ ] First sign-in with ikrigel@gmail.com shows the admin area
