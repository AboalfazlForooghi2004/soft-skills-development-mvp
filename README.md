# Rooyesh | رویش
پلتفرم فارسی توسعه مهارت‌های نرم — V2 در حال توسعه

[سند تعریف محصول](docs/PRD-v2.fa.md) · [وضعیت توسعه](docs/DEVELOPMENT.md) · [نقشه راه و جلسات](docs/ROADMAP.fa.md)

## Local development (isolated demo only)
Requires Node.js 22+, npm and Docker Compose.
```bash
cp .env.example .env.local
docker compose up -d --wait
npm install
npm run dev -- --hostname 127.0.0.1
```
Open http://127.0.0.1:3000. Use only synthetic data in the local database. Demo OTP: 12345 (not real authentication). Do not expose this development server or database publicly. Production builds deliberately disable legacy demo data routes and show a holding page.

```bash
npm run typecheck
npm run lint
npm run build
```
Dependency lockfile and execution verification are pending. Do not deploy the legacy demo as a public service. Real authentication, authorization, privacy controls, and database migrations are release blockers.

### Session-based local demo
Use synthetic numbers `09000000001` through `09000009999` with the fixed demo code. No SMS is sent. The demo uses an expiring HttpOnly session cookie, and state/profile/assessment/reflection routes derive the account from it. Production stays disabled. Use a disposable demo database; existing demo rows are not migrated.

Run domain tests without installing dependencies: `npm test` (Node 22+). The Skill Library exposes three existing learning tracks and five clearly labeled future categories.

V2 development adds goal-based paths and an authored scenario practice lab. Neither uses an external AI provider yet.

### Local content editor
Set `ROOYESH_DEMO_CONTENT_ADMIN_PHONES=09000000001` in `.env.local` only for an isolated synthetic demo. Sign in with that account, then open `/admin/content`. Manage scenario drafts, submit for review, publish and archive. Published revisions are immutable; create a new revision to update content. A single demo editor can perform review and publish; production RBAC/separation of duties is not implemented. Do not expose this service publicly.

## Public preview (Render)
Set `ROOYESH_PUBLIC_PREVIEW=true` in production and leave `ROOYESH_DEMO_MODE=false`. The preview uses authored learning content and local browser interactions only; it does not use a real database, accept personal records, or enable legacy routes. A non-secret placeholder `DATABASE_URL=postgresql://unused:unused@127.0.0.1:5432/unused` satisfies the legacy module initialization. Do not attach real database credentials until the production auth/migration work is complete. Build with Node 22, `npm install --no-audit --no-fund && npm run typecheck && npm run build`; start with `npm start -- --hostname 0.0.0.0` (Next uses Render's PORT).

## GitHub Pages preview
The `Publish Rooyesh preview` workflow builds an isolated static copy of the public preview and publishes only `out/`. It excludes API and admin routes and does not use any database or secrets. Enable once under repository Settings → Pages → Build and deployment → Source → GitHub Actions, then run the workflow or rerun its failed deploy job. Expected URL: https://aboalfazlforooghi2004.github.io/soft-skills-development-mvp/. Guest progress can optionally be saved in the current browser; it is not synchronized or sent to the server. Users can clear it at any time. The full server app remains unchanged. The static preview is not a production release.

## Optional local protected test preview (F02a)
No additional npm package, database, SMS, cloud provider or account is required. Build the isolated static preview in a fresh directory outside the repo, then use the optional local test server:
```bash
STAGE="$(mktemp -d)/preview"
node scripts/prepare-pages.mjs "$STAGE"
(cd "$STAGE" && npm install --no-audit --no-fund && npm run build)
node scripts/local-test-server.mjs "$STAGE/out" 3000
```
Open the printed 127.0.0.1 login URL and enter the random access code printed in the terminal. The test gate binds only to IPv4 loopback, uses an expiring HttpOnly/SameSite cookie and rotates a single in-memory session. Restart revokes access sessions. The browser's optional guest progress is separate and survives logout/restart until cleared. Never expose this HTTP-only test server via a tunnel/proxy/public network; it is not production auth, account registration or cloud synchronization. Public GitHub Pages stays independent. No personal data should be entered. To log out via the local browser, close the server (Ctrl+C); an authenticated same-origin POST to /_test/logout also revokes the session. 

## Optional Academy AI draft tool
The existing Academy works offline. For editorial drafts only, verify the Cloudflare Workers **Free** plan in the dashboard, create a fresh minimally scoped Workers AI token and set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `ROOYESH_CONFIRMED_WORKERS_FREE=yes` in an ignored local env file. Run `node --env-file=.env.local scripts/draft-academy.mjs 'گوش دادن فعال'`. No automatic requests, retry, paid fallback, public API, or publishing. The flag is manual confirmation, not billing verification; do not use on a paid account. Do not send personal data. Output is an unreviewed draft. Model: `@cf/openai/gpt-oss-120b`. Live connectivity is not yet verified.

## Optional AI Coach (local test only)
Use the static preview build steps above. Confirm Workers **Free** in your Cloudflare dashboard and create a fresh scoped token; never use the token previously posted in chat. Add `ROOYESH_ENABLE_TEST_COACH=yes`, `ROOYESH_CONFIRMED_WORKERS_FREE=yes`, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` to ignored `.env.local`, then run `node --experimental-strip-types --env-file=.env.local scripts/local-test-server.mjs "$STAGE/out" 3000`. Sign in with the terminal code and open a multi-turn practice. Only consented fictional text is sent; no personal information. Five attempted calls per UTC day per running process, ten seconds between requests, no automatic retries or paid fallback. Restart resets local count; this is not account quota tracking or verified billing. Keep Workers Free and monitor actual usage; disable by removing the enable flag. GitHub Pages never calls the provider. Live connectivity and output quality remain unverified. Do not expose local server publicly.

## Live coach benchmark (manual only)
Revoke previously shared API tokens and create a fresh scoped token. Confirm Workers Free and available quota. Add repository Actions secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` via GitHub Settings > Secrets and variables > Actions. Run **Live AI Coach benchmark (manual)** on main, checking confirm_free_plan. The five synthetic cases use the actual adapter; stop at first error, no retries, no paid fallback. Download `coach-benchmark` artifact for structured output and latency. It contains synthetic text only; automatic validation is not educational quality approval. Alternatively set the ignored local `.env.local` variables and run `node --experimental-strip-types --env-file=.env.local scripts/benchmark-coach.mjs`. Review `coach-benchmark.json` locally. Never commit credentials or benchmark results. Live testing is pending until credentials and free-plan status are confirmed.

## Guest growth journal
Open Growth Plan and start a weekly plan. The selected goal and track stay fixed for that week. Three self-reported tasks and a structured reflection can be retained using existing opt-in browser storage (latest 12 weeks); individual weeks or all guest progress can be deleted. JSON export contains structured records only. Free notes are temporary and cleared on leaving the view or changing week. No AI calls or cloud sync; suggested review days are not notifications. Avoid personal or confidential information.

## Growth analytics
Open Growth Plan → Analytics (also accessible from the dashboard). Catalog totals count unique completed lessons and scenarios, not mastery or attempts. Weekly activity uses journal records only; unrecorded weeks are unknown, not zero. Compare Skill DNA only after explicitly selecting an in-session baseline and completing a new assessment with the same full three-question domain coverage. This is descriptive self-report, not validated growth measurement. No telemetry, new persisted fields, cloud sync or API.
