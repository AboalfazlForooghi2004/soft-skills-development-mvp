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

## F01 — Guest progress (public preview)
Opt-in browser localStorage for lesson identifiers, completed scenario identifiers, and selected goal. Versioned format, validation, stable track/order keys, explicit clear, storage failure feedback, and domain tests. No personal details, cloud sync, or database changes. Browser checks and owner acceptance remain pending. See ROADMAP.fa.md.

## F02a — optional loopback-only test backend
Owner requested minimal critical dependencies in the test environment. Added an optional Node built-in HTTP gate for the existing static export, random access code, one expiring in-memory session, cookie protections, origin/host checks, bounded requests, failed-login limit and static file containment. Three HTTP integration tests. No cloud dependency, database changes or production authentication; F02b remains deferred. F01 CI and Pages deploy succeeded (18 domain tests). F02a manual browser acceptance and CI pending.

## F04a — Skill DNA self-report prototype
F02a CI and Pages deploy succeeded (21 tests). Added nine authored behavioral frequency questions across the three available tracks, explicit missing evidence, per-track minimum of two usable responses, deterministic self-report-based plan ordering only if all three tracks have enough responses. Explicit learning goal still takes precedence. Session memory only, no storage of answers or scores, no AI/DB/new dependency. Six additional domain tests, human content review and manual browser checks pending. Not validated for competence, personality, hiring or diagnosis.

## F05a — structured Academy and optional AI drafts
Skill DNA fixed TypeScript accumulator; 27 tests and Pages successful. Added measurable objectives, level markers and one knowledge check per existing lesson (15); new completion requires a correct check; previous completed lessons retained. Added optional local-only Cloudflare AI authoring adapter and CLI, no runtime dependency or published AI content. GPT-OSS-120B chosen for free-plan eligibility and reasoning capability; live inference and Persian quality not tested. Five additional domain/adapter tests (mocked network), human content review and manual UI checks pending. Full CMS remains pending.

## F06a — multi-turn authored simulation lab
F05a passed 32 tests and Pages deployment. Added three distinct versioned simulations with three turns each, choice-dependent authored reactions and evidence linked to decisions, not competency scores. Optional free-text rehearsal and self-checklist remain ephemeral; they do not influence computed feedback. Quick exercises and their progress remain intact; new IDs are separate and recorded only after completion. Five engine tests added. No AI call, new package, backend or database changes. CI, manual UI and human content review pending.

## F08a — Business Lab on shared engine
F06a passed all 37 tests and Pages deploy. Added four authored business simulations (sales, contract negotiation, interview, leadership), three turns each, using the existing SimulationLab and replay engine. Optional per-scenario rubric labels support business value and risk without changing the existing soft-skill rubric. One practice hub with three categories, same guest progress, no additional package/cloud API or DB. Three tests added; CI, browser checks and human review pending.

## F07a — optional AI coach feedback
Business Lab passed 40 tests and build. Added optional loopback authenticated coach endpoint, catalog-backed input, explicit per-call consent, fixed GPT-OSS-120B, evidence substring validation, structured feedback, request size/time/cooldown/in-memory daily attempt cap, offline fallback, no storage or public provider calls. Seven added tests (five adapter, two HTTP); mock only. No dependencies or actual API calls. Live quality, free-plan verification, manual browser tests and full multi-turn AI roleplay remain pending.

## F07b — live benchmark preparation
F07a CI passed 47 tests; Pages deployed. Added five synthetic fixtures, bounded sequential benchmark, latency, validation report and a manual-only Actions workflow with scoped secrets and Free-plan confirmation. Three mock benchmark tests. No live call: DNS unavailable in development environment, fresh token and confirmed free plan required. Human quality assessment remains pending.

## F07c — coach prompt v2 after live baseline
Live run 49119668660 attempt 2 returned 5/5 structurally valid replies, mean 19.92s. Review revealed boundary advice contradicted learner's own deadline and sales feedback missed risk reduction via pilot. Added authored stage constraints across all 21 turns, concise 1–2 feedback items, Persian text/length checks, 1200 token cap, temperature 0.2, prompt version, optional provider usage telemetry, benchmark baseline comparison and per-case checkpoint. Five tests added. No semantic correctness guarantee; repeat live benchmark manually, review quality and actual quota separately. No new dependency or paid fallback.

## F07c recovery — prompt v2.1
Live V2 run 49121671426 failed first fixture with invalid_feedback (17.987s); cause not recorded. Keep stage constraints and known Chat Completions endpoint, restore successful v1 token ceiling and maximum feedback count/length, accept strictly a whole optional JSON fence, retain exact evidence checks and Persian text checks. Reject truncated output even when JSON parses. Allowlisted diagnostics and usage on failures; checkpoint and log only safe reason codes. Five regression tests added. CI and live manual benchmark pending; no claim that semantic quality or latency improved.

## F07c recovery — prompt v2.2
Run 49123676984: 60 CI tests and Pages passed; live 1/2, provider HTTP 200 and finish stop for both, second invalid_json. First still suggested work before learner deadline. Request explicit JSON object mode experimentally (model parameter listed, support list ambiguous); simplify structural prompt with valid example; restrict opening boundary rubric and strengthen deadline constraint. Synthetic-only raw invalid artifact via explicit CLI callback; normal user-facing path retains no raw content. Two regression tests. No additional dependencies, no automatic retry, no confirmed live improvement yet.

## F09a — weekly growth journal
AI coach V2.2 passed live run 49124629399 (5/5 structured) and 62 CI tests. Added calendar-week goal/track snapshot, three self-reported learning/application tasks with suggested days 1/3/7, structured reflection/next action, 12-week local history, per-week delete and JSON export, ephemeral free note. Existing opt-in guest progress format remains backward compatible. Six domain tests; no new API, package, cloud storage or actual reminders. Manual UI and CI pending.

## F10a — local growth analytics
F09a CI 68/68 and Pages passed. Owner approved analytics. Added distinct catalog activity counts, 4/8/12-week journal summaries with unknown-vs-zero distinction, self-reported reflection/application counts, and explicit in-session Skill DNA baseline with full same-version item coverage per domain. No event tracking, new persisted fields, proficiency inference, cross-session comparison or remote calls. Six domain tests, CI/browser checks pending. Next: comprehensive review before pilot.
