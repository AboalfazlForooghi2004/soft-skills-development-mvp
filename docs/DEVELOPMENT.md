# Development status — V2 / P0
## Implemented in first increment
- Unpacked original 26 source files; ZIP retained in main history.
- Local demo opt-in and fail-closed production boundary on legacy data routes and homepage.
- Demo OTP checked on server; still not authentication.
- Unknown user ID no longer falls back to default user.
- Removed automatic competence-score inflation on reflection submission.
- Local PostgreSQL Compose, example env, gitignore and README.

## Pending / release blockers
- Real SMS OTP provider, secure sessions, ownership enforcement and CSRF/rate limits. Demo accepts arbitrary user IDs; only isolated synthetic local data permitted.
- Database migrations, constraints, transactions, seed isolation and concurrency.
- Calendar-day activity, deduplication, accurate streak/weekly calculations; current counters remain demo-only.
- Separate server-computed assessment evidence and immutable baseline, update celebration UI for activity vs competence.
- Lockfile, dependency validation, automated tests, CI and actual build/browser/integration tests. No runtime tests executed in this increment.
- Content model and catalog, CMS, AI roleplay, growth journal and analytics follow P0.

## Second increment: local session isolation
- Added hashed, expiring, database-backed demo sessions and logout; same-origin checks on mutations.
- Login required before dashboard; no first-user fallback or seeded personal history for fresh databases.
- Authenticated account owns API requests; profile changes allowlisted; client cannot set activity counters. Demo switcher removed.
- Real phone/SMS verification, shared deployment, production migration and rate limiting remain blocked. The local fixed demo code is not real authentication.

## Third increment: assessment and activity correctness
- Server scores complete validated answers, preserving the initial baseline; assessment writes are transactional.
- Reflections validate input, require unlocked lessons and completed onboarding/assessment; transactional per-account lock, same-day identical submission deduplication, calendar-day streaks and Saturday-start weeks. Scores do not rise from practice alone.
- Activity is derived from history when reading state. Pilot uses Asia/Tehran; per-user timezone is pending.
- Corrected API response references, UI error handling and practice-completion wording. Added pure domain tests; integration/build status must be verified separately.

## Fourth increment: skill discovery and CI
- Added eight-category Persian skill library, search, available-only filtering, and lesson completion links. Only the original three tracks are available; five categories are roadmap placeholders.
- Added GitHub Actions domain and build checks. Full build depends on registry access and inherited dependency versions. No production release approved.

## Fifth increment — personalized learning
- Added six explicit goal modes, persisted per account, alongside the free-text personal goal. A deterministic planner prioritizes goal-relevant tracks, then lower self-assessment scores; recommends only unlocked lessons. No claim of validated adaptive intelligence. Existing three tracks remain the scope.
- Added growth-plan view, server-side goal allowlist, additive local schema change and planner tests.

## Sixth increment — Practice Lab prototype
- Three authored branching-choice scenarios with server-side answer validation and feedback. Attempts stored by session owner; history limited to 50. No LLM, voice, or validated competence score; separate from lesson streaks.
- CMS foundation pending; current scenarios are code-authored. Local demo only.

## Seventh increment — scenario CMS
- DB-backed scenario revisions, draft/review/published/archived state machine, local allowlisted admin API and JSON editor at /admin/content. One published revision per scenario, replacement archives old version, stale edits rejected. Learners receive only published scenarios; attempts record revision and feedback. Seeded original scenarios at v1. The admin role is only a local demo allowlist, not production RBAC. CMS for lessons and taxonomy remains pending.

## Eighth increment — text coach
- Three roleplay scenarios, bounded multi-turn conversation, session-owned history and deletion, authored guidance without API keys, optional Gemini adapter with consent, timeout and structured output validation. No competence scoring or voice. Provider errors are explicit, not disguised as AI feedback. Production and live provider verification remain blocked. Six learner replies maximum per conversation.

## Ninth increment — growth experience
- Added Skill DNA report using ordered assessment history, unique completed lessons, reflection counts and separate practice/coach/challenge activity totals. No manufactured scores, clinical interpretation, or combined competence index. Latest 30 assessment entries displayed.
- Added five authored real-world challenges with account-owned start/complete/delete flow, required self-reported evidence and database uniqueness. No competence or streak changes. Added tabs within existing growth area, rather than another main navigation item.
- Reset external-coach consent after a successful turn. Tests added for evidence bounds, transitions, dates and analytics; browser/database integration and live provider tests remain pending.
