# Rooyesh | رویش
پلتفرم فارسی توسعه مهارت‌های نرم — V2 در حال توسعه

[سند تعریف محصول](docs/PRD-v2.fa.md) · [وضعیت توسعه](docs/DEVELOPMENT.md)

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

### Text coach (local prototype)
The Coach tab works without API keys using explicitly labeled authored guidance. Optional Gemini mode requires `ROOYESH_COACH_PROVIDER=gemini`, `GEMINI_API_KEY`, and `GEMINI_MODEL` in `.env.local`; the user must opt in before each external submission. Only synthetic conversations are allowed in this demo. History is session-owned and deletable locally; deletion does not delete data previously sent to the provider. No live provider validation yet.

### Growth experience
Open «مسیر من» to switch between the personalized plan, Skill DNA report and five real-life challenges. Reports use account-owned data, separate self-assessment from activity, and show no score when evidence is missing. Challenges are self-reported, can be deleted, and do not inflate skill or streak scores. The report shows only the latest 30 assessment rows, while baseline and counts use all history.
