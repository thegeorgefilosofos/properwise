# Technical readiness

What a technical review of PROPERWISE checks, where the answer lives and what is
still open. Every row points to a file or a command, so a reader can verify it
instead of taking our word for it.

## Where things stand

| Area | State | Evidence |
|---|---|---|
| Schema as code | The database rebuilds from zero. CI does it on every PR. | `supabase/migrations/`, `npm run db:replay` |
| Tenant isolation | Row-Level Security on every table; a probe signs in as one account and asks for another's rows. | [`../db/rls-conventions.md`](../db/rls-conventions.md), `scripts/db/rls-probe.sql` |
| Privileged code | `SECURITY DEFINER` functions pin `search_path`; those open to anonymous callers are listed and checked. | `scripts/db/anon-surface.sql` |
| Second factor | TOTP, enforced in the proxy, in the API routes and in the database. | `proxy.ts`, `lib/auth/secondStep.ts`, `private.mfa_satisfied()` |
| Secrets | Only in the hosting environments. CI scans the repository and the client bundle. | [`runbook.md`](runbook.md), [`../compliance/key-rotation-policy.md`](../compliance/key-rotation-policy.md) |
| Environments | Staging and production are separate Supabase projects. A feature branch deploys to staging, `main` to production. | [`staging-setup.md`](staging-setup.md), `supabase-deploy.yml` |
| Backups | Nightly encrypted dump to private storage, a watchdog and a monthly restore drill. | [`runbook.md`](runbook.md#backups--restore) |
| Quality gate | Types, lint, tests, guards with mutation proof, database replay, production build and browser scans. | `ci.yml`, job «All green» |
| Correct figures | Tax rules live in one place, each with its source and expiry. | `lib/tax/`, `lib/billing/`, `lib/legal/validity.ts` |
| Performance | Client and server weight have limits that only go down. | [`../perf/README.md`](../perf/README.md) |
| Errors and health | Error reports with personal data removed, health check after each release. | `lib/observability/report.ts`, `health.yml` |
| Data protection | Data stored in the EU (Frankfurt), export and account deletion in the app, records of processing, impact assessment, subprocessor list. | [`../compliance/`](../compliance) |

## Open items

| Item | Why it matters |
|---|---|
| Second backup destination, or managed point-in-time recovery | The nightly copy lives with the same provider as the database. |
| Branch ruleset on `main` | It exists but is disabled; today the green gate is a team convention. |
| Leaked-password check | The provider offers it only on a paid plan. Length and complexity rules apply meanwhile. |
| Subprocessor agreements | The status of each one is in [`../compliance/subprocessors.md`](../compliance/subprocessors.md). |
| Known code debt | Listed in [`../ARCHITECTURE.md`](../ARCHITECTURE.md), section «Known debt». |

Findings accepted with a reason: [`../security-known-accepted.md`](../security-known-accepted.md).
