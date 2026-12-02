# ATMJoin

A unified recruitment portal for the Malaysian Armed Forces (ATM). It brings Army (TDM), Navy (TLDM) and Air Force (TUDM) recruitment into one site and one data model. Final-year software engineering project.

> All data in this repository is fictional. The portal is not affiliated with the Malaysian Armed Forces, and the eligibility, scoring and selection rules are assumptions made for the project (see [docs/decisions.md](docs/decisions.md)).

## What it does

- **Applicants** sign up, build a profile, browse open intakes, apply, upload documents, and follow their application through each stage with in-app notifications.
- **Recruiters** (one branch each) create and publish intakes with eligibility criteria, review applicants, and run five stages: Verification, Aptitude, Medical, Physical and Interview. They flag, finalize and then run the final selection with a quota and waitlist.
- **Super admins** manage recruiters, see every intake read-only, and view system-wide analytics and the audit log.
- Three tracks (Officer, Enlistment, Specialist) share the same five-stage pipeline. Outcomes for Aptitude, Medical and Physical are derived from entered measurements by pure, unit-tested functions.

## Screenshots

Captured from the seeded demo data.

| | |
| --- | --- |
| ![Home](docs/screenshots/home.png) **Public home page** | ![Find your fit](docs/screenshots/find-your-fit.png) **Find your fit** |
| ![Applicant applications](docs/screenshots/applicant-applications.png) **Applicant: application progress** | ![Recruiter intakes](docs/screenshots/recruiter-intakes.png) **Recruiter: intakes** |
| ![Stage results](docs/screenshots/recruiter-stage-results.png) **Recruiter: stage results** | ![Final selection](docs/screenshots/recruiter-final-selection.png) **Recruiter: final selection** |
| ![Recruiter analytics](docs/screenshots/recruiter-analytics.png) **Recruiter: analytics** | ![Admin metrics](docs/screenshots/admin-metrics.png) **Admin: cross-branch metrics** |

![Audit log](docs/screenshots/admin-audit-log.png)
**Admin: audit log**

## Stack

Next.js (App Router), React, TypeScript, PostgreSQL, Prisma, Auth.js (credentials, bcrypt), Zod, Recharts. Reads happen in Server Components and writes in Server Actions. Route Handlers are used only for auth and streaming uploaded files. Tests use Vitest (unit and integration) and Playwright (end to end).

## Getting started

Requires Node.js 20+ and a running PostgreSQL instance.

```bash
npm install
cp .env.example .env        # set DATABASE_URL and AUTH_SECRET
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000. The seed creates demo accounts that share the password `Demo-Passw0rd!`:

| Role        | Email                                  |
| ----------- | -------------------------------------- |
| Super admin | `admin@demo.atmjoin.test`              |
| Recruiter   | `recruiter.army@`, `recruiter.navy@` or `recruiter.air_force@demo.atmjoin.test` |
| Applicant   | `applicant@demo.atmjoin.test`          |

Uploaded documents are written to `STORAGE_DIR` (default `./storage`), outside the public web root.

### Optional: populated demo intakes

`scripts/demo-data.demo.ts` pushes a full intake through the real Server Actions against your dev database, and `scripts/demo-documents.demo.ts` uploads three sample images for each applicant (set `DEMO_DOCS_DIR` to a folder holding `IC Demo.jpg`, `Passport Image Demo.jpg` and `SPM Certificate Demo.jpg`; you supply your own placeholders).

```bash
npx vitest run --config vitest.demo.config.ts
```

## Scripts

| Command                    | Purpose                                              |
| -------------------------- | ---------------------------------------------------- |
| `npm run dev` / `build` / `start` | Development server, production build, production server |
| `npm test`                 | Unit tests                                           |
| `npm run test:integration` | Integration tests (creates a separate `<db>_test` database) |
| `npm run e2e`              | Playwright end-to-end tests                          |
| `npm run lint` / `typecheck` / `format` | Code quality                            |

## Project layout

```
app/          routes (public, auth, staff), server actions, route handlers
components/   UI components
lib/          domain logic: eligibility, stage outcomes, selection, analytics, queries
prisma/       schema, migrations, seed
tests/        integration and end-to-end tests
docs/         decisions log
```

## Design decisions

[docs/decisions.md](docs/decisions.md) records each rule, whether it was confirmed or an assumption, and why.
