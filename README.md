<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/properwise-logotypo-lefko.png">
  <img src="public/brand/properwise-logotypo-skouro.png" alt="PROPERWISE" width="300">
</picture>

<sub>Η γραφειοκρατία του ακινήτου στην Ελλάδα, σε μία εφαρμογή.</sub>

### The paperwork of owning property in Greece, kept by one app.

[**properwise.gr**](https://properwise.gr) · [English](https://properwise.gr/en) · [For accountants](https://properwise.gr/en/for-accountants) · [Calculators](https://properwise.gr/en/tools) · [Pricing](https://properwise.gr/en/pricing) · [Trust](https://properwise.gr/en/trust)

[![Production health after the latest release](https://github.com/thegeorgefilosofos/properwise/actions/workflows/health.yml/badge.svg?branch=main&event=push)](.github/workflows/health.yml)
[![Source-available, all rights reserved](https://img.shields.io/badge/licence-source--available-555)](#license)

<br/>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero-dark.png">
  <img src="docs/readme/hero.png" alt="PROPERWISE on a laptop and a phone: the owner's overview with the year's net result and the next tax deadlines, and a scanned electricity bill being filed" width="880">
</picture>

<sub>The app's own components with sample data, in the theme your GitHub uses. Interface in Greek.</sub>

</div>

> **Source-available, not open source.** This code is proprietary and published
> for reading only. All rights are reserved and no licence is granted to use,
> copy, modify or distribute it, except as GitHub's Terms of Service allow
> (viewing and forking on GitHub). The production service, which holds customer
> data, runs at [properwise.gr](https://properwise.gr). Report vulnerabilities
> privately, as described in [`SECURITY.md`](SECURITY.md).

**Contents:** [The problem](#the-problem) · [What it does](#what-it-does) ·
[Architecture](#architecture) · [Correct numbers](#tax-and-legal-correctness) ·
[Security](#security) · [How quality is held](#how-quality-is-held) ·
[Local development](#local-development) · [CI/CD](#cicd) ·
[Layout](#repository-layout) · [Docs](#documentation) · [Contributing](#contributing) · [License](#license)

## The problem

A Greek landlord with a single flat deals with the same state systems as a
small business. Every lease is declared to ΑΑΔΕ, the tax authority, and
repeated on form Ε2 with the yearly return. ΕΝΦΙΑ, the property tax, arrives as
an act in myAADE and is paid in instalments. Short stays need a registry number
and their own declarations. Utility bills, repair receipts, common charges and
platform payouts pile up in email, on paper and in photos on a phone.

When tax season opens, the accountant asks for all of it, sorted, and works out
the tax from whatever turns up.

PROPERWISE turns each document into a record the moment it arrives, keeps every
deadline in one calendar and gives the accountant a direct view of the year:
photograph a bill, a lease or a receipt, and income, expenses, tenants, tax and
deadlines follow, until the accountant gets a year that is ready to file.

## What it does

### One photo, filed in four places

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/scan-dark.png">
  <img src="docs/readme/scan.png" alt="Left: a scanned electricity bill with property, document type and folder already chosen. Right: the expenses screen it feeds" width="880">
</picture>

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/scan-flow-dark.webp">
  <img src="docs/readme/scan-flow.webp" alt="A loop of four real screens: the overview, the scan sheet, the draft filled in from an electricity bill, and the expenses it lands in" width="400">
</picture>
<br/><sub>The flow, screen by screen: overview, scan, check the draft, filed. The reading step returns the bench's fixed sample.</sub>
</p>

A photo or PDF of a bill, receipt, lease or tax document is read by the model
and turned into a draft: provider, period, amount, due date, property and
folder. The owner checks it and confirms with one tap. The same record updates
bills, expenses, the calendar and the property folder. Professionals' receipts
get their expense category from the work described on them
(`lib/billing/scanPrompt.ts`).

### Tax and deadlines that come to you

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/tax-dark.png">
  <img src="docs/readme/tax.png" alt="Left: the owner's overview with the year's net result after tax and what is due next. Right: the accounting tab showing how much of the tax return is already prepared" width="880">
</picture>

Rental income tax, ΕΝΦΙΑ and its instalments, the short-stay registry and every
other deadline the owner has, month by month, in the calendar and as phone
notifications. The accounting tab says how much of the return is already
covered by the owner's own data and what is still missing. Every figure comes
from the same calculators as the public tools (`lib/tax/`, `lib/facts/`).

### Rent and tenants

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/rent-dark.png">
  <img src="docs/readme/rent.png" alt="Left: a tenant with current rent, overdue balance and deposit. Right: recording January rent across several properties in one step" width="880">
</picture>

A ledger per lease, overdue balances, deposits, receipts and a tenant portal.
Rent for many properties is recorded in one step. Rent adjustment follows a
fixed rate or the ΕΛΣΤΑΤ consumer price index, with the commercial-lease cap
where it applies, and produces a signed notice for the tenant
(`lib/documents/rentAdjustment.ts`).

### Straight from myAADE

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/myaade-dark.png">
  <img src="docs/readme/myaade.png" alt="Importing the ΕΝΦΙΑ act from myAADE: properties found, the yearly total and instalments, and which ones are new" width="880">
</picture>

The ΕΝΦΙΑ act downloaded from myAADE is read in the browser, in a web worker,
by rule-based parsers written against the real forms. No model is involved.
Properties are matched to the ones already in the account, the tax becomes
instalments in the calendar, and nothing is saved until the owner confirms
(`lib/myaade/`).

### A portal for accounting firms

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/accountants-dark.png">
  <img src="docs/readme/accountants.png" alt="Left: an accounting firm's client list with what is missing per client. Right: the owner's view of the firm, its access level and a revoke link" width="880">
</picture>

Owners give their accounting firm access and choose how far it goes:
read only, upload documents, or keep the books on their behalf. Firm members
work under roles and must use two-step verification. The firm sees what is
missing from each client and asks for it inside the app, without a phone call.
The owner sees every change the firm made, can undo what was written today or
yesterday, and can revoke access at any time
([/for-accountants](https://properwise.gr/en/for-accountants)).

### Public calculators, and the same engine for Claude and ChatGPT

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/calculator-dark.png">
  <img src="docs/readme/calculator.png" alt="The public ΕΝΦΙΑ calculator on a laptop and a phone: square metres, zone price, floor and age in, the yearly tax, the next instalment and every coefficient out" width="880">
</picture>

The public calculators for ΕΝΦΙΑ, rental tax, short-term against long-term
letting, rent adjustment, purchase costs, mortgages and yield run the same code
as the app, show each coefficient and cite the law and the date it was checked.
They work without an account and compute on the device.

The same functions are published as a read-only
[Model Context Protocol](https://modelcontextprotocol.io) server at
`https://properwise.gr/api/mcp` (Streamable HTTP, no authentication), so Claude
and ChatGPT can answer Greek property questions from them, with the source and
a link that opens the same result on the site. Vercel only rewrites the path
(`next.config.ts`); the server is a Supabase edge function
(`supabase/functions/mcp`) bundled from `lib/mcp/` by
`scripts/build-mcp-edge.mjs`. It holds no keys and reads no database.

### And more

Noa answers in Greek from the owner's own numbers, by text or voice, and opens
the screen that does the job; her answers are scored against a fixed question
set (`npm run noa:eval`). Tariff comparison that shows when each price was last
checked, mortgage tracking, iCal sync with short-stay platforms, a portfolio
view for managers, co-owner splits and Excel export. The public site is
bilingual, Greek first and English under `/en`; the app itself is Greek.

<sub>Every image here comes in light and dark and follows your GitHub theme. The app screens are the app's own components rendered from the bench in `scripts/perf-bench/`, with sample data; the calculator is the production build of the public page. Regenerate all of them with `node scripts/perf-bench/build-mobile.mjs && node scripts/readme/screens.mjs` (the header of that script shows how to include the calculator).</sub>

## Architecture

```mermaid
flowchart TB
    Browser["Browser<br/>public site · app · token links"]
    AI["Claude · ChatGPT<br/>MCP clients"]
    Next["Next.js on Vercel<br/>pages · API routes · /api/mcp rewrite"]
    Model["Anthropic API<br/>scan · Noa"]
    subgraph Supabase
        direction TB
        PG[("Postgres<br/>RLS on every table")]
        Edge["Edge functions<br/>email · push · iCal · myDATA · rates"]
        MCP["mcp edge function<br/>read-only calculators"]
        Cron["pg_cron → pg_net"]
    end
    GH["GitHub Actions"]

    Browser -->|"public key + session"| PG
    Browser --> Next
    AI --> Next
    Next -->|"rewrite, no code of its own"| MCP
    Next -->|"server-only key"| Model
    Next -->|"service role, few routes"| PG
    Cron --> Edge
    Edge -->|"service role"| PG
    GH -.->|"migrations · functions"| Supabase
```

- **Stack.** Next.js (App Router) and TypeScript on Vercel; Supabase for
  Postgres, storage, auth and Deno edge functions, with pg_cron for schedules;
  the Anthropic API for reading documents and for Noa; Resend for email;
  Sentry for error reports, sent without an SDK.
- **Domain logic outside the framework.** Tax, billing, accounting, documents
  and parsers live in `lib/` as plain TypeScript with tests next to each file.
  Pages, the MCP server and the edge functions call the same functions, so a
  number on the public site, in the app and in a Claude answer cannot drift.
- **Two trust boundaries.** The browser reaches Postgres only with the public
  key and the user's session, so Row-Level Security decides every read and
  write. Privileged work runs in edge functions and in the few server routes
  RLS cannot judge (webhooks, token links); the service client may only be
  imported from server files (`lib/supabase/service.ts`, held by a guard).
- **Server weight is budgeted.** Each deployment's traced server bytes are
  measured from the production build and may only go down
  (`npm run perf:server`, `docs/perf/server.json`). That budget is why the MCP
  server runs as an edge function and not as a Vercel route.

[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) covers layers, data flow, auth,
billing, calendar sync, Noa, firm accounts and known debt.

## Tax and legal correctness

A wrong tax figure shown with confidence is worse than none. The rules:

- **Numbers come from code, never from prose.** Tax, ΕΝΦΙΑ, deadline and price
  figures are computed in `lib/tax/` and `lib/billing/`; each figure is
  defined once in `lib/facts/` and shown everywhere with the same label
  ([`docs/facts.md`](docs/facts.md)). A digit typed by hand into copy or an
  image in such a place is a guard failure and a review finding (`AGENTS.md`).
- **Every regulated value carries its source and an expiry.**
  `lib/legal/validity.ts` registers each one with where it lives, the law or
  official page it comes from (ΦΕΚ, ΑΑΔΕ decision, ministry page), how long it
  holds (`validTo`) and when a person last checked it (`checkedAt`). A value
  read only by a tool keeps `checkedAt` empty and is marked unchecked, never
  "checked". `scripts/guard-validity.mjs` fails when something has expired,
  expires within 45 days or has gone unchecked for a year.
- **Official sources are watched.** Scheduled workflows check ΑΑΔΕ form
  editions, the ΕΛΣΤΑΤ index, tariff prices and tax-data validity; a research
  workflow reads ΑΑΔΕ, ΦΕΚ and ministry pages against the registries and opens
  an issue for a person when something changed. It never edits code.
- **Protected paths.** `lib/tax/**`, `lib/billing/greekTax.ts`,
  `lib/billing/enfia.ts`, `lib/legal/validity.ts`, `supabase/migrations/**`,
  `docs/legal/**`, `docs/compliance/**`, `data/**`, `docs/perf/*.json` and
  `.github/workflows/**` change only with a cited source or a measurement in the
  pull request.
- **Estimates say so.** Calculators state that they are estimates, not the
  official assessment and not tax advice, and the app tells the owner where the
  official figure is.

## Security

- **Row-Level Security on every table**, written to the conventions in
  [`docs/db/rls-conventions.md`](docs/db/rls-conventions.md) and executed in
  CI: `npm run db:replay` asks, as tenant A, for tenant B's rows
  (`scripts/db/rls-probe.sql`).
- **Two-step verification where it matters.** Accounting-firm members must use
  it, and an administrator with a second factor must complete it (`aal2`)
  before admin policies apply. The rule lives in the database
  (`private.mfa_satisfied()` in restrictive policies), not only in the UI.
- **No TAXISnet credentials, ever.** The app never asks for them and never
  files on the owner's behalf. The myAADE ΕΝΦΙΑ act is a PDF the owner
  downloads, parsed on the device.
- **myDATA keys.** An owner's own myDATA key is stored encrypted in Supabase
  Vault, and only after ΑΑΔΕ has accepted it; a rejected key is deleted. An
  accounting firm's key is not stored, and a firm's import runs only when the
  firm starts it (`supabase/functions/mydata-sync/README.md`).
- **Strict CSP.** A per-request nonce with `strict-dynamic`, no inline scripts
  (`proxy.ts`). Webhooks are verified in constant time.
- **Secrets stay server-side.** Server keys may only be read from server files
  (held by guards); CI scans the diff for secrets and the built client bundle
  for server keys. Signed-in and token-link pages are `noindex`
  (`lib/seo/noindex.ts`).
- **No tracking.** No advertising or analytics cookies; traffic is measured
  anonymously and without cookies.

Reporting: [`SECURITY.md`](SECURITY.md). Findings accepted on purpose, with
the reason: [`docs/security-known-accepted.md`](docs/security-known-accepted.md).

## How quality is held

Rules that matter are code, not convention. Each line below names the place
where the rule is enforced.

| Rule | Where it is enforced |
|---|---|
| **Guards that prove themselves** | Every `scripts/guard-*.mjs` is discovered and run by `npm run guards`; nothing to register. Each one has a mutation in `scripts/lib/mutations.mjs` that injects the exact bug it exists for, and `npm run guards:verify` requires it to turn red. A guard that cannot fail does not merge. |
| **Ratchets that only go down** | Lint debt (`lint:ratchet`), raw colours (`color:ratchet`), visual defects (`optiki:ratchet`), client page weight (`docs/perf/budget.json`), server bundle weight (`docs/perf/server.json`) and the design scale. A raise needs an explicit, explained baseline change. |
| **Layout on real engines** | Browser scanners over a matrix of phones, tablets and desktops, in Chromium and in WebKit, dark and light: horizontal scroll, overlaps, tap targets, alignment, label heights, number columns, keyboard reach, accessibility. |
| **The database, executed** | `npm run db:replay` builds every migration on a real Postgres, replays the app's own writes as an authenticated user (`scripts/db/write-flows.ts`) and probes Row-Level Security across tenants (`scripts/db/rls-probe.sql`). |
| **Tests next to the code** | `npm test` discovers every `*.test.ts` and runs each in its own process under `TZ=UTC`. Bug fixes start from a test that is red on the old code (`.claude/skills/kokkini-dokimi/`). |
| **Production, watched** | Scheduled checks for tax-data validity, ΑΑΔΕ form editions, the ΕΛΣΤΑΤ index and price freshness; a daily security sweep, a weekly quality pass, a monthly restore drill and a watchdog on the nightly backup. |

**Measure it yourself.** This README states no counts on purpose: counts
written here went stale, and `scripts/guard-readme-counts.mjs` keeps them out.
Each of these prints the current figure:

```bash
ls scripts/guard-*.mjs | wc -l                 # guards
git ls-files '*.test.ts' '*.test.tsx' | wc -l  # test files
ls supabase/migrations/*.sql | wc -l           # migrations
ls .github/workflows/*.yml | wc -l             # workflows
npm run perf:server                            # server weight against its budget
```

## Local development

Node 22 (`.nvmrc`), as in CI.

```bash
npm ci
cp .env.example .env.local      # fill in the Supabase and provider keys you have
npm run dev                     # http://localhost:3000
```

The public pages and calculators work without keys; the signed-in app needs a
Supabase project. Every variable is documented in `.env.example` and in
[`CONTRIBUTING.md`](CONTRIBUTING.md#environment-variables).

> This project tracks a fast-moving Next.js release. Read the bundled guides in
> `node_modules/next/dist/docs/` before touching framework code; see
> [`AGENTS.md`](AGENTS.md). After a squash merge, restack the branch with
> `bash scripts/rebranch.sh`.

The checks CI runs, locally:

```bash
npm run check                   # typecheck, lint ratchet, tests, guards; stops at the first failure
npm run guards:verify           # each guard turns red on its own mutation
npm run build                   # production build
npm run perf:server             # server weight against docs/perf/server.json (after a build)
npm run db:replay               # migrations, writes and RLS on Postgres 16
```

Never pipe a check: `npm run guards | tail` reports the exit code of `tail`.
Redirect to a file instead: `npm run guards > guards.txt 2>&1; echo $?`.

| Script | What it does |
|---|---|
| `dev` · `build` · `start` | Next.js development server, production build and production server. |
| `check` | `typecheck`, `lint:ratchet`, `test` and `guards` in that order. |
| `test` | Every `*.test.ts` and the messaging verifiers (`scripts/test.mjs`). |
| `guards` · `guards:verify` | Every `scripts/guard-*.mjs`, then each guard against its own mutation. |
| `db:replay` | Migrations, the app's writes and RLS probes on a local Postgres 16 (needs `initdb`, `pg_ctl` and `psql`). |
| `e2e` · `e2e:*` | Browser suites through `playwright-core` and a local Chromium. Some need `npm run dev` running; others build their own bench first. |

## CI/CD

| Workflow | When | What |
|---|---|---|
| `ci.yml` | every pull request to `main` | Secret scan, dependency audit, lint ratchet, typecheck (app and Deno), guards and their mutations, db-replay, tests, production build, bundle secret scan, then the browser suites. One gate job, «All green», must pass. |
| `supabase-deploy.yml` | push touching migrations, functions or their config | Migrations and edge functions: `claude/**` to staging, `main` to production, with a failure alert. |
| `vercel-deploy.yml` | by hand | Uploads the code with the Vercel CLI and builds it on Vercel, for when a deployment cannot start from Git. |
| `db-backup.yml` · `backup-watchdog.yml` | daily | Encrypted database dump, and periodically the users' files, to a private storage bucket; a later job raises an alert when the latest one is missing. |
| `backup-restore-drill.yml` | monthly, or by hand | Downloads the latest sealed backup, checks it against its manifest, decrypts it, restores it into a throwaway Postgres and compares row counts of the key tables. |
| `security-daily.yml` · `weekly-quality.yml` | scheduled | Security sweep and a production quality pass. |
| `health.yml` | push to `main` | Production health right after a release; between releases the `health-check` edge function runs from pg_cron. |
| `validity.yml` · `aade-editions.yml` · `elstat-cpi.yml` · `price-freshness.yml` | scheduled | Tax-data validity, ΑΑΔΕ form editions, the rent index, tariff prices. |
| `research.yml` | scheduled, per topic | Reads official sources against the repository's registries; a confirmed change becomes an issue for a person. Runs within a monthly budget. |
| `db-types.yml` | schema change on `main` | Opens a pull request with regenerated database types. |
| `grok-gefyra.yml` | the `claude` label on an issue | An agent works the issue and opens a pull request, which goes through the same gate; a person merges. |

A pull request with a merge conflict runs no CI at all; it looks pending, not
red. Dependabot keeps npm packages and Actions current through the same gate.

## Repository layout

| Path | What lives there |
|---|---|
| `app/` | Next.js App Router: public site, `/en`, auth, API routes. |
| `app/dashboard/` | The signed-in app. |
| `app/portal/` · `app/accountant/` · `app/checkin/` · `app/imerologio/` · `app/plirosa/` | Token-gated links for tenants, accountants and guests. |
| `components/` | Shared UI on one token layer (`app/globals.css`). |
| `lib/` | Domain logic, framework-free and unit-tested: `tax/`, `billing/`, `accounting/`, `documents/`, `facts/`, `myaade/`, `mcp/`, `legal/`, `i18n/` and more. |
| `supabase/migrations/` | The schema, rebuilt from scratch in CI. |
| `supabase/functions/` | Edge functions (Deno) and their `_shared` modules. |
| `scripts/` | Guards, ratchets, browser scanners, db-replay, generators, the README screens. |
| `data/` | Source registries for prices and accounting rules, and the energy regulator's published tariff data. |
| `docs/` | Engineering, database, infrastructure, performance, legal and org notes. |

## Documentation

| Document | Covers |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Layers, data flow, auth, billing, sync, Noa, firm accounts, known debt |
| [`docs/GLOSSARY.md`](docs/GLOSSARY.md) | Greek domain and tooling terms in English |
| [`supabase/README.md`](supabase/README.md) | Schema reference |
| [`docs/db/rls-conventions.md`](docs/db/rls-conventions.md) · [`docs/db/security-and-automation.md`](docs/db/security-and-automation.md) | Row-Level Security model, security posture and automation |
| [`docs/infra/runbook.md`](docs/infra/runbook.md) · [`docs/infra/staging-setup.md`](docs/infra/staging-setup.md) · [`docs/infra/migrations.md`](docs/infra/migrations.md) | Deploys, secrets, backups, incidents, staging, migrations |
| [`docs/infra/acquisition-readiness.md`](docs/infra/acquisition-readiness.md) | Technical due-diligence checklist |
| [`docs/perf/README.md`](docs/perf/README.md) | How weight and speed are measured |
| [`docs/facts.md`](docs/facts.md) | Every figure, its function and its screens |
| [`docs/mcp/katalogos.md`](docs/mcp/katalogos.md) | The MCP server's directory listing material (Greek and English) |
| [`docs/org/apofaseis.md`](docs/org/apofaseis.md) | Owner decisions, dated, newest first (Greek) |
| [`.claude/skills/fylakas/SKILL.md`](.claude/skills/fylakas/SKILL.md) | How to write a guard (Greek) |

## Contributing

[`CONTRIBUTING.md`](CONTRIBUTING.md) has setup, checks, protected paths and the
language policy. In short:

- Work on a branch and open a pull request; `main` accepts nothing else. A
  ruleset requires the «All green» gate and blocks force pushes.
- Every PR gets an independent review that reports only what can break, with
  file, line and confidence (`AGENTS.md`, "Review guidelines").
- A person squash-merges. Nobody merges their own PR. After a merge, restack
  with `bash scripts/rebranch.sh`.
- A rule that matters becomes a guard with a mutation that proves it fails;
  baselines and budgets are never raised to make CI green.

## License

No open-source licence. The code is published for reading; all rights are
reserved, as the notice at the top says. There is no `LICENSE` file on
purpose.

---

<div align="center"><sub>© PROPERWISE. All rights reserved. Source-available; no licence granted.</sub></div>
