# ATM Join

A unified recruitment portal for the Malaysian Armed Forces (Angkatan Tentera Malaysia, ATM). It brings the Army (TDM), Navy (TLDM) and Air Force (TUDM) into one site, one applicant profile and one data model.

Final year project for the Bachelor of Computer Science (Software Engineering), Universiti Tenaga Nasional.

<p align="center">
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,postgres,prisma,nodejs,vitest&perline=8" alt="Next.js, React, TypeScript, Tailwind CSS, PostgreSQL, Prisma, Node.js, Vitest" />
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Auth.js-000000?logo=authjs&logoColor=white" alt="Auth.js" />
  <img src="https://img.shields.io/badge/Zod-3E67B1?logo=zod&logoColor=white" alt="Zod" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=white" alt="ESLint" />
  <img src="https://img.shields.io/badge/Recharts-22B5BF" alt="Recharts" />
</p>

> **Disclaimer.** This is a student project with mock data only. It is not affiliated with the Malaysian Armed Forces. The eligibility, scoring and offer rules are assumptions made for the project, not confirmed ATM rules (see [Limitations](#limitations) and [docs/decisions.md](docs/decisions.md)). Branch logos and photos are used for demonstration only.

## Why this project

Each ATM branch runs its own recruitment channel with its own procedures, eligibility rules and documents. Applicants have to visit several sites and repeat the same work. Recruitment offices have no shared view of the pipeline. Eligibility, vacancies and selection timelines are laid out differently on each site, so they are hard to compare, and the interfaces feel dated, especially on mobile.

ATM Join answers this with one portal:

- one profile and one set of documents, reused for every application to any branch
- the same five-stage process for every branch, with criteria stored as data on each intake
- a clear status tracker for applicants and a rule-based workflow for recruiters
- every change that affects an outcome is checked, recorded and explained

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

## Features

**Applicants**
- Explore branches, careers, eligibility and step-by-step guides without signing in
- "Find your fit" quiz that suggests a branch and track
- Sign up, keep one profile, upload documents (PDF, JPEG, PNG)
- Apply to open intakes of any branch. Eligibility (age, education, CGPA) is checked on the server
- Track each application through the five stages, see the schedule for the next step, and receive in-app notifications
- Accept or decline an offer before its deadline. Accepting one offer withdraws the other live applications
- Light, dark and system themes, responsive layout, keyboard navigation and labelled controls

**Recruiters** (scoped to their own branch)
- Create, publish and complete intakes with a quota, open and close times, criteria and scoring weights
- Enter the result of each offline assessment per applicant, flag results for review, and finalize each stage for the whole intake
- Preview and confirm the ranked final selection, then manage offers and promote from the waitlist
- Post announcements and view branch analytics

**Super admin**
- Manage recruiter accounts, see every intake read-only, and view cross-branch metrics
- Search and filter the append-only audit log

## Recruitment pipeline

Every application, whatever the track (Officer, Enlistment or Specialist), passes through the same five stages. The assessments happen offline, and recruiters enter the results.

```mermaid
flowchart LR
    A[Apply] --> V[Verification] --> P[Aptitude] --> M[Medical] --> Y[Physical] --> I[Interview] --> S{Final selection}
    S -->|top N| SEL[Selected]
    S -->|next W| WL[Waitlisted]
    S -->|rest| REJ[Rejected]
    SEL --> O{Offer}
    O -->|accept| ACC[Accepted]
    O -->|decline or no response| FREE[Place freed]
    FREE --> WL2[Promote next waitlisted]
```

- **Outcome derivation.** For Aptitude, Medical and Physical the recruiter enters measurements (score, height and weight, run time, push-ups, sit-ups) and the server derives PASSED or FAILED from the intake's criteria. Verification and Interview are decided by hand. Any result can be FLAGGED with a remark, and a flag must be resolved before the stage can be finalized.
- **Stage gate.** Applicants never advance one by one. A recruiter finalizes a stage for the whole intake, and only when the previous stage is finalized and every in-progress applicant has a result. Passers move on, failures are rejected with the stage recorded, results lock, notifications are created and an audit entry is written, all in one transaction that re-checks the gate.
- **Final selection.** Each scored area becomes a fraction between 0 and 1 and is multiplied by the intake's weight (the four weights add up to 100). Applicants are ranked by total points, then aptitude points, then application order. The top N are selected, the next W are waitlisted, the rest are rejected. The server recomputes the result inside the confirming transaction and refuses it if it differs from the preview.
- **Offers and waitlist.** A selected applicant must respond by a deadline at the end of a Malaysia-time calendar day. A missed deadline is derived when the offer is read, so no scheduled job is needed. Promotion locks the intake row so two recruiters cannot promote the same applicant.

## Architecture

One Next.js codebase, with no separate backend service.

```mermaid
flowchart TB
    B[Browser: React, Tailwind CSS] --> N
    subgraph N[Next.js App Router on Node.js]
        SC[Server Components: reads through role and branch scoped queries]
        SA[Server Actions: session and role check, Zod validation, transaction, audit entry]
        RH[Route Handlers: Auth.js sign-in, document streaming]
        LIB[lib: pure recruitment rules]
    end
    N --> DB[(PostgreSQL via Prisma)]
    N --> FS[(Private document storage outside the web root)]
```

- **Reads** happen in Server Components through query functions that enforce the user's role and branch.
- **Writes** go only through Server Actions. Each one checks the session, role and branch scope, validates its input with Zod, runs in a transaction and writes an audit entry.
- **Route Handlers** exist only for Auth.js and for streaming uploaded documents to authorised users.
- **Recruitment rules** (eligibility, outcome derivation, the stage gate, scoring and ranking, offers) are pure functions in `lib/`, separate from the framework, so they can be unit tested.

## Engineering highlights

**Integrity enforced in the database, not just in code**
- `CHECK` constraints: weights add up to 100, benchmarks are positive, date and age ranges are valid, a recruiter must have a branch and other roles must not
- A partial unique index allows one live application per applicant per intake, while still allowing re-application after withdrawing
- Triggers make the audit log append-only (no `UPDATE` or `DELETE`) and freeze each application's submitted profile snapshot, answers and documents
- System-generated codes (for example `INT-ARMY-2027-0001`) come from a counter table, never from user input

**Security and privacy**
- Authorisation is checked inside every Server Action. Recruiters can never read or change another branch's data
- The session token holds only the user id. Role, branch and active status are re-read on every request, so deactivating an account takes effect immediately
- Passwords are hashed with bcrypt (12 rounds), at least 10 characters. Failed logins are rate limited per email, counted in the database, and give one generic message
- Uploads are validated by their real content type and size, stored under random names outside the web root, and streamed only to the owner or an authorised recruiter
- Sensitive values (IC numbers, medical results, doctor notes, contact details) never appear in lists, logs or audit text. Applicants see only pass or fail for their own stages, never scores
- Every write is audited with the fields changed, never their values

**Concurrency and safety**
- Finalizing a stage, confirming selection, promoting from the waitlist, withdrawing and responding to offers each run in one transaction with row locks, so double submissions and simultaneous recruiters are safe
- Irreversible actions ask for confirmation in the interface

**Testing**
- 206 unit tests cover the pure rules: eligibility, the stage gate, outcome derivation, scoring and ranking, offers and waitlist, intake edit locks and date handling
- Integration tests run every Server Action against a real PostgreSQL database (a separate test database that is created automatically). They cover role and branch isolation, concurrent finalize, immediate effect of deactivation, document access rules and that no sensitive value leaks into logs or audit text
- Playwright end-to-end tests drive the real browser, including a full journey from application through all five stages to an accepted offer

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, Lucide icons |
| Database | PostgreSQL, Prisma 7 (migrations, transactions) |
| Auth | Auth.js (credentials), bcryptjs, JWT session with the user id only |
| Validation | Zod 4 (the same schemas drive server and browser checks) |
| Charts | Recharts |
| Password strength | zxcvbn-ts (advisory meter on sign-up) |
| Testing | Vitest, Playwright |
| Quality | ESLint, Prettier |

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

## Limitations

This is a working prototype.

- **No corrections after a stage is finalized.** A late error, for example at the Interview stage, cannot be fixed once the final selection is confirmed.
- **Unconfirmed rules.** The scoring fractions, waitlist depth, 14-day offer window, the limit of two active applications, the Specialist track rules and the Find Your Fit scoring are proposed assumptions. They are kept in a few modules so they can be replaced once real rules are known.
- **In-app notifications only.** No email or SMS, and no reminder before an offer deadline.
- **No self-service password reset and no multi-factor authentication.**
- **Document storage.** Files sit on local disk, are not encrypted at rest and are not scanned for malware.
- **English only.** Text is kept in a central message catalogue, so Bahasa Malaysia can be added.
- **Mock data.** The portal is not connected to any ATM or government system.

## Future work

Confirm the recruitment rules with the organisation, add corrections after finalize with a second approval, email and SMS notifications, self-service password reset and MFA, Bahasa Malaysia, a recruiter dashboard across intakes, encrypted cloud storage with malware scanning, and identity verification against national records.

## Design decisions

[docs/decisions.md](docs/decisions.md) records each rule, whether it was confirmed or an assumption, and why.
