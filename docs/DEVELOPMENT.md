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
