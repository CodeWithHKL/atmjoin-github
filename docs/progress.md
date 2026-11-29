# Progress

Last updated: 2026-11-29

## Current phase
Backend and the UI for all three roles are built and committed. The public pages come from the owner's reference app; login, signup, intake detail, profile and every applicant, recruiter and super admin screen were designed in the same style without references and need the owner's review. Every public page now exists: Find Your Fit was the last one (2026-11-29).

## Owner answers, 2026-11-30
- Accepting or declining an offer asks for the typed six-digit number.
- The documents page and apply form say to upload only the highest qualification.
- Saving an intake shows an "Intake saved." toast (the inline message vanished).
- Audited reveals removed: recruiters see every submitted answer; super admins use `/admin/lookup` (by application code: submitted name, IC number, Medical result). `app/actions/reveal.ts`, `RevealForm`, `RevealContent`, `RevealAnswer` and the reveal schemas are gone; `lookUpApplication` is in `lib/queries/admin.ts`.
- Postponed: text catalogue for Bahasa Malaysia (see decisions); recruiter dashboard (owner: later).
- Public pages reviewed against the system (privacy policy, guide, FAQ, eligibility, contact): contradictions fixed and portal rules filled in; see decisions 2026-11-30.
- Super admin Intakes (`/admin/intakes`, read-only list and intake page): `listAllIntakes`, `getIntakeForAdmin` (lib/queries/admin-intake.ts), `getIntakeStageOverviewForAdmin`; shared list pieces in `components/intakes/`, `FactList` for admin detail rows. Tests: `tests/integration/admin-intakes.itest.ts`, admin and recruiter-intakes e2e.
- Applicant email on the applicant pages (recruiter and super admin) and in the applicants search (text with an @).
- Recruiter identity: `User.fullName` and `User.serviceNumber` (migration `20261130130000_recruiter_name_service_number`), entered at creation, editable on the recruiter page, shown in the list, account menu and audit log. Seed gives the demo recruiters fake names and `DEMO-` numbers.
- Recruiter accounts: a page per recruiter (`/admin/recruiters/[userId]`) with account facts, work counts, recent activity, move/deactivate and "Set a new temporary password" (`resetRecruiterPassword`, `getRecruiterDetail`). The temporary password fields have the eye button.
- Audit log: one search box over actor email, action, entity type and entity id start (`q`), plus Role and dates; the Remark column is no longer shown. Staff tab titles read "ATM Join Recruiter" / "ATM Join Admin".
- Super admin Applicants (`/admin/applicants`, replaces Look up): the recruiters' list across every branch with a Branch filter; the person page adds each Medical result. Shared components in `components/applicants/`; queries `listAllApplicants`, `getApplicantForAdmin`, `getAllApplicantFilterOptions`.
- Staff navbar: recruiter and admin pages live in `app/(staff)` (no footer) and the navbar shows the role's own sections; e2e `tests/e2e/staff-navbar.spec.ts`.
- Super admin Settings page removed; the application cap is the fixed `MAX_ACTIVE_APPLICATIONS` again and the `SystemSetting` table is dropped.
- Recruiter Applicants menu: `/recruiter/applicants` and `/recruiter/applicants/[applicantId]` (`lib/queries/branch-applicants.ts`, search rule in `lib/applicant-search.ts` with unit tests, components `BranchApplicant*`). Integration `tests/integration/branch-applicants.itest.ts`, e2e `tests/e2e/branch-applicants.spec.ts`. The person count uses a groupBy over the filtered applications, fine at demo scale; a COUNT(DISTINCT) in SQL would be the step up for very large branches.
- Migration `20261129175201_application_profile_snapshot`: each application keeps the submitted name, IC, date of birth, gender and citizenship; a trigger blocks changes. Recruiter lists, gender benchmarks and the super admin IC reveal read the copy. The recruiter's applicant page shows a "Details" section with the IC number (`components/recruiter/SubmittedApplicantDetails.tsx`, `getSubmittedApplicantDetails`).
- Migration `20261130000000_application_core_documents`: applications keep their core and "other" files too (`ApplicationDocument.kind`, `item` only for catalogue files). Applying requires the three core documents; the apply form lists them with upload and is now the only way to apply. The verified-evidence lock was removed. Recruiter document lists, the Verification worklist's missing-documents note and the file route read what was sent. Test applicants (`createApplicant`) get three document rows by default; e2e helpers `signUpReadyToApply` and `applyThroughForm`. The demo-data script gives its applicants placeholder files.

## Typed confirmation (2026-11-29)
Applying asks with a plain confirmation that lists the intake; withdrawing also asks the applicant to type back a six-digit number shown in the dialog. Both send the intake code from the page, which the server checks (see decisions). `ConfirmDialog` gained `details` and `confirmNumber`; builders in `components/feedback/intake-confirm.ts`; rule in `lib/confirmation.ts`. Integration tests call `applyConfirmed` / `withdrawConfirmed` from `tests/integration/helpers.ts`; e2e tests call `confirmDialog(page, label, true)`, which reads the number from the dialog. Checks: typecheck, lint, 206 unit, 137 integration, 66 Playwright pass (one stories test needed a rerun; a page-load timing flake unrelated to this).

## Per-intake requirements, Phase B (2026-11-29, done)
- Step 1 done: the requirements section on the intake form (`components/recruiter/IntakeRequirementFields.tsx`), saved together with the intake. Browser test `tests/e2e/intake-requirements.spec.ts`. Next and eslint-config-next upgraded to 16.4.6.
- Step 2 done: the documents page has an "Asked for by some intakes" group for the six catalogue kinds. The verified-evidence lock now covers only core and "other" documents. The file cap is 15.
- Step 3 done: "Additional details" on the profile page, one collapsible block per information item with its own Save and Clear. Field editors live in `components/requirements/` (reused by the apply form). `lib/requirement-drafts.ts` converts between form drafts and catalogue values (unit tested). Browser test `tests/e2e/profile-answers.spec.ts`.
- Checks after steps 2 and 3: typecheck, lint, 201 unit, 136 integration and all 64 Playwright tests pass on Next 16.4.6.
- Step 4 done: the intake page lists "What you'll need" (core plus the intake's extras). For an intake with extras, "Apply now" opens `/careers/intakes/[code]/apply`: read-only details from the profile, the asked-for documents with upload, the information items pre-filled from the profile, the write-back notice, and submit with a confirm dialog. Intakes without extras keep one-click apply. Browser test `tests/e2e/apply-form.spec.ts`; `tests/e2e/open-intake-cli.ts` gained `create-with-requirements`.
- Step 5 done: the recruiter's applicant page shows "Submitted for this intake" (the snapshot): documents with View, plain answers in readable form (`components/requirements/AnswerValue.tsx`), and next of kin and declarations hidden behind an inline Reveal that asks for a reason (audited). Activities must now be unique, like SPM subjects.
- Checks after step 5: typecheck, lint, 202 unit, 136 integration, `next build` and all 66 Playwright tests pass.
- Phase B is complete. Open: none of the catalogue answers feed eligibility (future work).
- Test note: Next keeps the previous page hidden in the DOM after navigating (`cacheComponents`), so a test that reuses labels across pages should reload first.
- Fixed 2026-11-30: saving changes on an intake now shows an "Intake saved." toast, which survives the form remounting from the stored values (the inline "Saved." message vanished at once).

## Per-intake requirements, Phase A: backend (2026-11-29, committed b90cf02)
Applicants apply per intake with answers pre-filled from their profile. Recruiters pick extra requirements per intake from a catalogue. See decisions 2026-11-29 (Per-intake requirements).
- Schema and migration `20261129122352_intake_requirements`:
  - new models `IntakeRequirement`, `ProfileAnswer`, `ApplicationAnswer`, `ApplicationDocument`
  - new enum `RequirementItem`, six new `DocumentKind` values, `Document.supersededAt`
  - an immutability trigger and CHECK constraints
- `lib/requirements.ts`: the catalogue, Zod schemas and `resolveSubmission` (the pure rule for apply), with 16 unit tests.
- Actions:
  - `setIntakeRequirements` (intake.ts)
  - `applyToIntake(intakeId, answers?)`: stores the snapshot and writes back to the profile. New errors `requirements_missing` and `answers_invalid` (item names only).
  - `saveProfileAnswers` (profile.ts)
  - `revealApplicationAnswer` (reveal.ts, recruiter, audited)
  - `document.ts` supersedes linked documents instead of deleting them.
- Queries:
  - `lib/queries/requirements.ts`: `getIntakeRequirements`, `getApplyRequirements` (pre-fill), `getMyProfileAnswers`, `getApplicationSubmission` (masked)
  - the public intake detail now lists the intake's requirements
- Messages: catalogue labels in `messages.requirements`; labels for the new document kinds.
- Seed: four intakes have requirements, and the demo applicant has three saved answers. The seed adds requirements idempotently, skipping intakes that already have applications. In the current dev database that means only Navy Officer Cadet and Air Force Specialist Pilots got them.
- Tests: `tests/integration/requirements.itest.ts` (13 tests).
- Checks: typecheck, lint, 194 unit, 136 integration and `next build` pass. Playwright not re-run (no UI changed except the extra error lines in `ApplyButton`).
- No UI yet. Phase B needs the owner's references for:
  - the recruiter's requirements editor
  - the apply form with pre-fill and the write-back notice
  - the recruiter's submission panel with reveal
  - catalogue fields on the profile page
  - uploading the new document kinds
  Until then an intake whose required items are not on the profile can't be applied to from the UI (the apply button shows what is missing).
- `setIntakeRequirements` from this phase was later replaced by `options.requirements` on create and update (see Phase B).

## Demo data for the supervisor demo (2026-11-01)
`npx vitest run --config vitest.demo.config.ts` runs `scripts/demo-data.demo.ts` against the DEV database through the real Server Actions (auth stubbed by `tests/integration/setup.ts`). It is rerunnable: an intake that already exists is skipped. It added two Army enlistment intakes and fake applicants (`live.applicant@` and `demo.a2..a15@demo.atmjoin.test`, seed password): "Army Enlistment Drive Nov 2026" (9 applicants, four stages finalized, interview results entered, selection preview not yet confirmed; quota 3, so 3 selected and 2 waitlisted) and "Army Enlistment Drive Dec 2026" (closed, 6 applicants, Verification: 2 passed, 1 flagged, 3 pending). `DEMO_SET=2` loads a spare copy (Jan/Feb 2027 intakes, `live.applicant2@`, `demo.b2..b15@`) for retaking a recording after the irreversible steps; set 1 is untouched. Nothing was deleted; the leftover `E2E ...` intakes are still in the recruiter list. Committed 2026-11-28 (the demo document images in the project root are not). Once the Nov intake is confirmed it cannot be undone (no corrections in v1), so rerunning needs a fresh database or new titles.

## More changes 2026-11-29 (committed)
- Title bands get a bottom line in dark mode: `--band-edge` token (transparent in light, `#333` in dark), on all 16 bands.
- `/privacy` built (see decisions 2026-11-29): `app/(public)/privacy/page.tsx`, `components/legal/LegalPage.tsx` and `LegalSection.tsx`, content in `components/legal/privacyData.ts`, e2e in `tests/e2e/legal.spec.ts`.
- `/accessibility` built on the same `LegalPage` component (see decisions 2026-11-29).
- `/sitemap` built (see decisions 2026-11-29); the navbar menu data now lives in `components/site/menu.ts`. The e2e test opens every sitemap link.
- `/life-in-atm/stories/[slug]`: a page for each of the 12 people stories, so the "Read their stories" buttons no longer 404 (see decisions 2026-11-29). Placeholder content, marked "Sample story" on each page.
- "Skip to main content" link on every page (see decisions 2026-11-29); removed from the accessibility statement's known issues.

## Login and signup layout (2026-11-29, committed)
- The yellow edge on the "Ready to apply?" strip is now on top and bottom (`border-y-4`).
- `/login` and `/signup` moved to the `app/(auth)` route group (same URLs): navbar kept, no footer. The navbar's Suspense setup is now `components/site/SiteHeader.tsx`, used by both layouts.
- Signed-out navbar on those pages: no profile icon; `/login` keeps "Apply Now" (to signup), `/signup` shows "Log in" instead. New Playwright test in `tests/e2e/auth.spec.ts`.
- Checks: typecheck, lint, 175 unit, 123 integration, the auth e2e file and `next build` pass. `npm audit` reports advisories for next 16.4.2 (fix in 16.4.6); not upgraded, needs the owner's approval.

## Changes 2026-11-29 (committed)
- Theme toggle: the new theme grows as a circle from the button (View Transitions API), also with reduced motion on.
- Navbar hide/show slide: smoother curves (0.45 s in, 0.35 s out), also with reduced motion on.
- "Ready to apply?" strip: dark digital camo with a yellow edge; "Need help?" strip: faint topographic contours. Both are generated SVG masks (`scripts/generate-patterns.mjs`) filled with colour tokens. Fixed button colours on dark bands (a self-referencing CSS variable dropped the yellow; light-mode hover was white on white) and icons in outline buttons now follow the label on hover.
- Find Your Fit quiz at `/find-your-fit`: 7 or 8 questions, suggests a branch (match % per branch) and a track (eligible or why not), shows open intakes for that pair and links onward. Its own photos (public domain, sources in decisions.md) and the branch emblem on the result. Answers stay in the browser. Scoring is PROPOSED (`lib/fit.ts`, 14 unit tests); Playwright covers two full runs.
- Checks: typecheck, lint, 175 unit, 123 integration, 54 Playwright tests and `next build` pass.
- Noted for later: on `/branches/[slug]` Next warns that `params` is read outside a Suspense boundary (pre-existing; the page renders fine, navigation is not instant). A long-running dev server once lost its static-paths workers ("Jest worker encountered 2 child process exceptions"), most likely to memory pressure; restarting the dev server fixed it.
- The three demo document images in the project root are still uncommitted (owner has not decided).

## Changes 2026-11-27 to 2026-11-28 (committed)
- Desktop navbar: each dropdown's links now sit under the hovered tab (the reference app put them in a fixed first column).
- Finalized stages show a read-only list of every non-withdrawn applicant's result and recorded values (`StageResultSummary`); before, the list was empty once passers moved on. Integration test added.
- Intake detail page: the location links to Google Maps in a new tab; quota and the scoring-weights box were removed from the public view.
- Checks: typecheck, lint, 161 unit, 123 integration tests and `next build` pass. Playwright not re-run.
- The dev server and build print a notice that Next.js 16.4.2 has a known security advisory; upgrading is the owner's call (pinned dependency).
- Still open then: find-your-fit page (built 2026-11-29), owner review of reference-less screens, the open questions under "Resume here".

## Open and close times (2026-10-30)
Intake `opensOn`/`closesOn` (date) became `opensAt`/`closesAt` (timestamptz) with migration `intake_open_close_times`, applied to the dev database. Pure rules compare Malaysia `YYYY-MM-DDTHH:mm` strings (`malaysiaNow`, `toMalaysiaDateTime`, `fromMalaysiaDateTime` in `lib/clock.ts`); the recruiter form uses `datetime-local`. The Verification gate now opens when the close time has passed. Typecheck, lint, 103 unit tests, 99 integration tests and `next build` pass. Playwright was not re-run. See decisions.md, 2026-10-30.
Risks: the seeded intakes in the dev database were moved to open today by the owner and migrated to 00:00 / 23:59 on their dates; the e2e helper `open-intake-cli.ts` was updated but not run.

## Locked fields on the intake form (2026-10-30)
The recruiter edit form now shows a lock badge ("Locked" with the reason as tooltip and screen-reader text) beside every field the server would refuse to change: track, criteria, weights, benchmarks and the open time once applications exist; every field on a completed intake. After Verification is finalized the close time carries the hint "can be shortened but not extended". The rules come from `intakeFieldLocks` in `lib/intake-rules.ts` (unit tested), next to `checkIntakeEdit`, which stays the server's authority. 34 Playwright tests pass (including the date-time change).

## Stage filter on the intake list (2026-10-30)
`/recruiter/intakes` has a Stage filter (All, the five stages, Finished) and each non-draft row shows "Stage: ...". Pure helper `currentIntakeStage` in `lib/pipeline.ts`; the filter is in `listBranchIntakes` (`lib/queries/intakes.ts`). Typecheck, lint, 111 unit tests, 103 integration tests and the new Playwright test pass; `next build` was not run (dev server is up).

## Stage states on the Stages page (2026-10-30)
`/recruiter/intakes/[id]/stages` shows a progress strip (five steps) and marks each card Finalized (lock), Current (yellow highlight, `aria-current="step"`) or Upcoming (dashed, Finalize replaced by "Finalize the previous stage first."). Pure helper `stageProgressState` in `lib/pipeline.ts`; colour tokens `--stage-*` in `app/globals.css`; `StageStateBadge` and `StageProgress` components. 35 Playwright tests, unit and integration tests pass. Not checked visually in light/dark or on a phone width.

## Recruiter analytics (2026-10-30)
New `recharts` 3.10.1 dependency (owner-approved). Pure aggregation in `lib/analytics.ts` (unit tested), branch-scoped queries in `lib/queries/analytics.ts` (integration tested), chart components in `components/analytics/`, pages `/recruiter/analytics` (paged intake table, 10 per page) and `/recruiter/intakes/[id]/analytics` (new tab), "Analytics" in the recruiter menu. Colours are `--viz-*` tokens. Typecheck, lint, 122 unit, 109 integration and `next build` pass; Playwright 39/40 in the full run (the one failure, an intake-detail test, passes on its own and looks like a race with other tests retiring intakes). Checked visually in light and dark at desktop width, not on a phone.
Known gaps: the palette validator passed the blue (series) colour against the grey neutral but flags grey as below the chroma floor by design (it is the context colour, never a category); the tooltip is Recharts' default shape with our colours; the super admin page has no charts.

## Super admin charts and branch filter (2026-10-30)
`/admin/metrics` gains comparison and single-branch charts and a branch filter (`BranchFilter`, `lib/branch-selection.ts`, `lib/queries/admin-analytics.ts`, `MultiDailyChart`, `--viz-army/navy/air` tokens). Typecheck, lint, 133 unit, 112 integration, 41 Playwright tests and `next build` pass. Checked visually in light and dark at desktop width, not on a phone. The dev database only has applicants for Army (plus leftover E2E intakes), so Navy and Air Force charts show "Nothing to show yet" until they have data. `next build` prints a warning about a stray package-lock.json in the user's home folder; it predates this work and is harmless.

## Branch colours in the super admin charts (2026-10-30)
`--viz-army/navy/air` now hold the branch hues, stepped per mode (validator passes in light and dark). One-branch view: branch-coloured line and card edges, grey rejections. Typecheck, lint, 133 unit, 112 integration and `next build` pass; Playwright 40 of 41 in the full run, the failure being the intake-detail test that flakes only in the full run (passes alone 3 of 3; it clicks the first public intake, which other tests retire mid-run).

## Windowed pager (2026-10-30)
`PageNav` no longer draws a button for every page: up to 7 pages show all numbers, more show the first, the last and a window of five around the current page with an ellipsis (`pageNumbers` in `lib/pagination.ts`, unit tested). Shared by every list, no caller changed. Typecheck, lint, 137 unit tests, 42 Playwright tests (including a pager test on `/admin/audit`, skipped when the log has 7 pages or fewer) and `next build` pass. Checked at desktop and phone width.

## Year filter on /admin/metrics (2026-10-30)
`?year=2026` (default: this year) or `?year=all`, one dropdown (`YearSelect`), by the year the intake opens (`lib/year-selection.ts`, unit tested); `getAdminAnalytics` and `getCrossBranchMetrics` take the range. The branch chips keep the year in their links. Existing admin integration tests now pass `year: "all"` because their intakes open in 2000. Typecheck, lint, 145 unit, 115 integration, 43 Playwright and `next build` pass. The intake-detail Playwright spec now retries once: it flaked three times in full runs because it clicks the first public intake while other specs retire theirs.

## Logout confirmation (2026-10-30)
Logout in `SiteNavbar` (desktop account menu and mobile drawer) asks "Log out?" through the shared `useFeedback().confirm` modal before calling `logOut`; text in `messages.logout`. The auth Playwright test cancels once, then confirms. Checked on desktop and a 390px phone. There is no "you have been logged out" toast, because the page reloads after sign-out.

## Track filter on /admin/metrics (2026-10-30)
`?track=OFFICER|ENLISTMENT|SPECIALIST` (default all), one dropdown in `MetricsSelects` (replacing `YearSelect`, which held only the year), `lib/track-selection.ts` (unit tested), and a track condition in `getAdminAnalytics` and `getCrossBranchMetrics`. Branch chips keep year and track in their links. Typecheck, lint, 150 unit, 118 integration and 44 Playwright tests pass. Checked at desktop and phone width. Not done: a chart that compares tracks side by side.

## Login and signup: glass card, full poster, confirm password (2026-10-30)
`AuthShell` is a full-page poster with a centred `.auth-glass` card (`--glass-*` tokens in `app/globals.css`; `TextField` has a `tone="glass"`). Signup has a Confirm password field, validated in the form and in `applicantSignupSchema` / `signUpApplicant`. The two forms now submit by handler, so a mistake no longer clears the typed values. Existing signup tests fill both fields and use the exact label "Password" (the confirm label would otherwise match). Typecheck, lint, 154 unit, 122 integration and 46 Playwright tests pass; checked at desktop and phone width, light and dark, plus the error state. Not changed: login still has one password field; password reset and show/hide are out of scope.

## Password strength meter (2026-10-30)
`PasswordStrength` under the signup password (advisory; Weak/Fair/Good/Strong plus advice), `lib/password-strength.ts` (lazy-loads zxcvbn-ts; `strengthLevel` is pure), `--glass-meter-*` tokens. The email typed is passed as a known word. Production bundle check: `/signup` loads 587 KB of JS before typing and fetches about 1.6 MB more (about 0.8 MB gzip) only once someone types a password; `/login` and `/` are unchanged. Typecheck, lint, 161 unit, 122 integration and 49 Playwright tests pass; checked on desktop and phone, light and dark. Not done: blocking weak passwords or a server-side common-password list.

## Show/hide password button
- Eye button on the password fields of login and signup (`PasswordField`, `TextField` got a `trailing` slot).

## Light glass on login and signup
- The card is white glass in the Light theme and dark glass in Dark; System follows the device. Token change in `globals.css` only, plus an inside focus ring for the eye button. Playwright test covers light, dark and system.

## See-through glass
- The glass card tint is lower (light white 45%, dark 35%) and the reduced-transparency fallback is lighter (white 62%, dark 58%), so the poster shows through even with Windows "Transparency effects" off. Meter and error colours on the light card were darkened for contrast.

## Small changes after the 7g report (all committed)
Re-applying after a withdrawal while the intake is open (partial unique index); recruiter navbar button in the branch colour; breadcrumbs on the intake detail page and the recruiter pages; "Applied" label on intake cards; coloured application statuses and branch colour plus track label on application cards; coloured intake statuses and a filled selected status filter on /recruiter/intakes; "Showing 1 to 20 of 45" count on the recruiter intake list (`ResultCount`, not yet on other lists); alert, toast and confirmation components built from the owner's snippets (see the Feedback components section; the `alerts/` reference folder was later removed); `await connection()` in components that read the session, which cleared Next's crypto prerender warning.

## Resume here (next session)
0. Dev loop: `npm run dev` (or `npx next dev -p 3000`); do not run `next build` while it is running, or restart it afterwards (it serves stale CSS otherwise). E2E against a running server: `E2E_PORT=3000 DEMO_PASSWORD=Demo-Passw0rd! npx playwright test` (33 tests). The dev database holds leftover `E2E ...` intakes and accounts from the tests; the owner declined a cleanup and a separate test database for now. The seeded intakes were moved to open today for the owner's trials (the seed file still says 5 January 2027).

1. Owner review of the screens built without references (see the 7b to 7g reports below); collect changes.
2. Owner review of Find Your Fit (questions and scores are PROPOSED drafts) and the new strip backgrounds.
3. Open questions that still need the owner: should super admins be able to open document files? Confirm the PROPOSED assumptions in `docs/decisions.md`. Answered 2026-11-30: recruiters see the IC number directly; applicants may edit their profile after applying, and each application keeps its own copy.
4. Consolidate the UI text that still lives in per-section data files into the message catalogue before adding Bahasa Malaysia.
5. Local setup if starting fresh: `.env` needs `DATABASE_URL` and `AUTH_SECRET` (copy `.env.example`); then `npx prisma migrate dev`, `npm run db:seed`. E2E: `DEMO_PASSWORD` set to the seed password, then `npx playwright test`.

## Phases
- [x] 0. Requirements captured (CLAUDE.md, decisions.md)
- [x] 1. Data model (Prisma schema, track enum, audit log) and auth, branch-scope helper
- [x] 2. Intake CRUD + lifecycle, eligibility, apply (cap 2)
- [x] 3. One stage end to end (Verification): result entry, finalize gate, audit
- [x] 4. Remaining four stages
- [x] 5. Final selection preview/confirm, offer response, waitlist promotion
- [x] 6. Audit log views, super_admin pages
- [x] 7. Public pages, login, profile, intake detail, applicant, recruiter and super admin screens (7a to 7g reports); find-your-fit added 2026-11-29
- [ ] 8. Extras

## Phase 7a report (public UI)
Built:
- Copied from `atmjoinui`: landing, branches, careers (tracks, intakes), eligibility, guide, life in ATM, with assets. Route group `app/(public)`, shell in `components/site`. Named exports; hard-coded colours replaced by tokens in `app/globals.css`; theme set on `<html>` before paint.
- Intake cards, the Intakes page and the landing/branch/eligibility cards read `listPublicIntakes` (new `status` filter, close-date order, page size). `lib/intake-timing.ts` (tested) derives days left; `lib/messages/en.ts` holds built text.
- Application cap is now a super_admin setting (`SystemSetting`, `setApplicationCap`), default 2.
- Copy fixed: enlistment has no CGPA; age ranges are per intake.
- Tests: 92 unit, 84 integration, 4 Playwright (`npx playwright test`; needs the seeded dev DB, and `DEMO_PASSWORD` set to the seed password for the demo login test).

Not done / risks:
- Missing references: `/find-your-fit` quiz, intake detail page (`/careers/intakes/[code]`, the card button links there and 404s), login and signup (navbar buttons use `#login`), `Apply Now` target, dashboards.
- The UI copy is still in per-section data files, not one catalogue. Consolidate before Bahasa Malaysia.
- Public copy to check against the backend: "Subject results" for enlistment and "background and security check" are not backend rules; the documents list (birth certificate, professional certificates) is wider than the three required kinds; the FAQ says "TBC" for the application limit.
- The navbar role is `null` until login exists.

## Phase 7b report (login and signup)
Built (no reference existed, so the design reuses the public pages' style; owner approved this approach and should review it):
- `/login` and `/signup` in `app/(public)`, with the signup-bg.png image panel on large screens. `app/actions/auth.ts` holds `logIn` (one generic error for wrong password, unknown email, deactivated and rate-limited) and `logOut`. Signup creates the account then logs in.
- The navbar role now comes from `getCurrentUser()` (database, every request) through `SessionNavbar`; the page body stays static. Logout is a form button.
- Playwright configured (`playwright.config.ts`, `tests/e2e/auth.spec.ts`).

Not done / risks:
- After login everyone goes to `/`: the role dashboards do not exist, so the navbar's dashboard and menu links still point to `#`.
- No "already signed in" redirect on /login and /signup.
- The login rate limit is keyed on email only, so it does not stop one IP trying many emails.

## Phase 7c report (intake detail page)
Built (no reference existed; same style as the other pages, owner approved designing it):
- `/careers/intakes/[code]` (the system code is the link): header with branch, track, location, dates, places and days left; requirements (age, education, CGPA only where the track uses one, aptitude pass score, height, BMI); physical benchmarks per gender; the five-stage schedule ("TBA" until set); how selection is weighted; an Apply panel.
- `lib/queries/intake-detail.ts`: `getPublicIntakeDetail` (PUBLISHED only; drafts, completed and malformed codes give not found) and `getApplyPanelState`. The Apply panel offers sign up/log in to visitors, nothing to staff, "applied" to those who applied, and the Apply button to applicants with a profile. The server action re-checks everything; failures show the specific reason, including eligibility failures.
- Text is in `lib/messages/en.ts`. Tests: 86 integration (2 new), 7 Playwright.

Not done / risks:
- There is no applicant profile page, so an applicant without a profile cannot apply from the UI; the panel says so. The demo applicant has a profile.
- A not-found intake is streamed, so the HTTP status is 200 with the not-found page (Next adds noindex); it is not a real 404 status.
- Weights and pass score are shown publicly; confirm that is acceptable (they are intake data, scores themselves stay hidden).
- The e2e wrong-password test now uses its own email, because failed logins count against an email and rate-limited the demo account.

## Phase 7d report (applicant profile page)
Built (no reference; same style, owner approved designing it):
- `/profile` for signed-in applicants (visitors go to /login, staff see a note). Fields: full name, IC number, date of birth, gender, citizenship, education, CGPA (shown only for a degree), phone and address (optional). Navbar "Profile" and the intake Apply panel link to it.
- `saveApplicantProfile` now returns the names of invalid fields (never values) so the form can highlight them. `getMyProfile` returns only the caller's own profile.
- Tests: 92 integration (6 new for the profile), 10 Playwright (3 new). Existing test files were left unformatted on purpose.

Not done / risks:
- Editing the profile after applying is allowed and changes what eligibility is checked against for future applications only; there is no rule yet about changing date of birth or education once applications exist. Needs a decision.
- The profile page shows the applicant their own IC number in full (it is their own data).
- No document upload page yet (the upload actions exist).

## Phase 7e report (applicant screens)
Built (no references; same style, owner approved designing them; please review):
- `/applications`: status filter, server-side pagination, one card per application with the five-stage stepper (state written out, not colour only), the current stage's schedule ("TBA" until set), the outcome text, offer Accept/Decline (with confirm), and Withdraw (only while allowed). Uses `listMyApplications` and `getMyProgress`, so no scores, ranks, remarks or medical values appear.
- `/documents`: required documents (derived from `requiredDocumentKinds`), upload/replace/view/remove, other documents, locked notice. The server still sniffs the file type and enforces size, count and lock.
- `/notifications`: notification text built from kind and params (`components/notifications/describe.ts`, text in `lib/messages/en.ts`), mark read, mark all read, unread filter; announcements under their own filter.
- Navbar applicant menu is now My applications, Documents, Notifications, Profile, Logout.
- Shared: `components/portal` (PortalPage guard, FilterChips, PageNav).
- Tests: 17 Playwright, including the full apply, follow and withdraw flow against an intake created in the dev database by `tests/e2e/open-intake-cli.ts` (run through tsx; it retires the intake afterwards).

Not done / risks:
- No "offer deadline near" notification (no scheduler); the card shows the deadline text only.
- No unread count in the navbar.
- Accept/Decline/Withdraw/Remove use the browser confirm dialog, not a styled dialog.
- The Playwright suite uses the dev server and dev database and left one flaky failure once (a signup test timed out on first compile); reruns passed.
- During streaming, the signed-out navbar fallback briefly holds a second copy of the page body in the DOM; it is replaced when the session resolves.
- Selection offers, waitlist and rejected states are covered by the pure functions and integration tests, but not by browser tests (they need recruiter screens to drive).

## Phase 7f report (recruiter screens)
Built (no references; same style, owner approved designing them; please review):
- `/recruiter/intakes`: the branch's intakes with status, track and title filters, search and pagination; `/recruiter/intakes/new` and the Overview tab edit form (all criteria, weights, benchmarks; client-side checks use the same Zod schema as the server; overlap warning with "Save anyway"; edit locks explained). Publish, Complete and Delete draft buttons only offer what the lifecycle rules allow.
- Intake tabs: Overview, Stages, Applicants, Selection, Announcements (`components/recruiter/IntakeWorkspace.tsx`).
- Stages: per-stage counts, schedule form, finalize with the gate's reasons shown, and a worklist per stage with one entry form per stage (Verification outcome; Aptitude score; Medical height, weight, fit, doctor note; Physical run, push-ups, sit-ups; Interview score and outcome), a Flag button and remark. Pass or fail for Aptitude, Medical and Physical is derived by the server.
- Applicants: names only, status filter; an applicant page lists documents with view links (audited by the download route).
- Selection: preview with counts and ranked table, Confirm (sends the preview fingerprint); after the Interview is finalized: places summary, selected and waitlist lists, Promote next (names the applicant it expects).
- Announcements: post form and list.
- Navbar recruiter menu is Intakes and Logout. The page body no longer sits inside the navbar's Suspense fallback (`SiteFrame`), so it is never rendered twice.
- Tests: 94 unit, 93 integration, 22 Playwright, including one full journey (apply, five stages entered by a recruiter, final selection, accepted offer) with an applicant and a recruiter in separate browser contexts.

Not done / risks:
- Recruiters have no way to see an applicant's IC number (open question in decisions.md); no reveal button exists for recruiters.
- No recruiter dashboard with counts across intakes; the intake list is the landing page.
- The worklist loads one result detail per row (up to a page of 20), which is fine now but not for large pages.
- Confirm dialogs are the browser's own. Finalize and selection are irreversible; there is no undo, as specified.
- A recruiter cannot correct a finalized stage (no corrections in v1), so a late error at Interview is unfixable, as specified.
- Playwright runs against the dev server and dev database with 2 workers. Test intakes are marked completed afterwards, and their applicants and applications remain in the dev database.
- Super admin screens are not built yet.

## Phase 7g report (super admin screens)
Built (no references; same style, owner approved designing them; please review):
- `/admin/metrics`: per-branch counts (intakes by status, applications by status, in progress by stage, offers with NO_RESPONSE derived). Counts only.
- `/admin/recruiters`: create a recruiter (email, temporary password, branch), filter by branch, status and email search, paginate; per recruiter: move to another branch and activate or deactivate (both ask first). Effects are immediate because the session is re-read each request; an e2e test shows an already signed-in recruiter being sent to log in after deactivation.
- `/admin/audit`: filters (action prefix, entity type, role, date range), paginated read-only table showing field names and remarks, never values.
- `/admin/settings`: the application cap (1 to 10), showing whether the built-in default is still in use.
- `/admin/sensitive`: audited reveal of an IC number or Medical result, found by application code (new `revealByCode` action). A reason of at least 10 characters that contains no IC number is required; the value is held only in the page state and is hidden on request. The audit entry holds the reason and target, never the value.
- Navbar super admin menu: Metrics, Recruiters, Audit log, Settings, Sensitive data, Logout.
- Tests: 94 unit, 95 integration, 27 Playwright.

Not done / risks:
- Super admins cannot open documents (decisions.md); no screen for that.
- The reveal has no rate limit and no second approval, as noted in Phase 6.
- Recruiter passwords cannot be reset (out of scope); a forgotten temporary password means creating a new account.
- The audit table shows actor emails to the super admin; whether that is acceptable for the real deployment is a privacy question to confirm.
- Dev database accumulates deactivated e2e recruiter accounts and completed e2e intakes.

## Documents report
Built:
- `lib/documents.ts` (pure): content sniffing by magic bytes, file-name sanitising, required kinds per track, upload policy, verification lock, inline/attachment choice. `lib/storage.ts`: random-key files on local disk, written via a temporary name.
- `app/actions/document.ts`: `uploadDocument` (multipart form: `kind`, `file`) and `deleteDocument`; both lock the applicant's profile row, audit with field names only, and clean up files on failure.
- `lib/document-download.ts` and `app/api/documents/[id]/route.ts`: authorised streaming (owner, or recruiter of a branch the applicant applied to); recruiter views are audited; everyone else gets 404, anonymous gets 401.
- `lib/queries/documents.ts`: the applicant's own list (no storage path) and a recruiter's per-application list with missing kinds; the Verification worklist now carries `missingDocuments`.
- Migration `document_content_type_size`; `next.config.ts` raises the Server Action body limit to 6 MB.
- Tests: 88 unit and 81 integration. New ones cover disguised files, oversize, empty, replace removing the old file, the 10-file cap, simultaneous uploads, the verification lock, owner/recruiter/other-branch/super-admin/anonymous access, deactivated accounts, a vanished file, and audit entries not containing file names. A live HTTP check confirmed 401 for anonymous and 404 for an unknown id.

Not done / risks:
- Uploaded files are not virus-scanned and not encrypted at rest. Images are not re-encoded, so image metadata (such as GPS) is stored as uploaded.
- Replaced or deleted files are removed after the database commit; a crash in between leaves an unreferenced file and there is no cleanup job.
- Super admins cannot open documents at all; add an audited reveal if you want that.
- Local disk storage will not survive a move to multiple servers.
- The upload action itself is covered by integration tests that call it directly; a browser-driven upload test comes with Playwright once there is a page.

## Phase 6 report
Built:
- `app/actions/admin.ts`: `createRecruiter`, `setRecruiterBranch`, `setRecruiterActive` (super_admin only, recruiters only, audited with field names).
- `app/actions/reveal.ts`: `revealApplicantIc` and `revealApplicantMedical`; the audit entry (reason and target, no value) is written in the same transaction as the read.
- `lib/queries/admin.ts`: `listRecruiters`, `getCrossBranchMetrics` (counts only), `listAuditLog` (filters and pagination).
- `app/actions/announcement.ts` and `lib/queries/announcements.ts`: recruiters post to their own published intakes; applicants still in the running are notified and can read them.
- `app/actions/notification.ts` and `lib/queries/notifications.ts`: list, count unread, mark one or all read, strictly the caller's own.
- Tests: 75 unit and 67 integration. New ones cover role gates for every new action, immediate effect of a branch change and of deactivation, password hashing, the reveal audit never containing the value, metrics exposing no personal data, audit filters and pagination, the audit table rejecting update and delete, announcement audience, and the earlier-missing login rate limiter tests.

Not done / risks:
- No password reset, so a recruiter who forgets the temporary password cannot recover it in the app (out of scope in v1, but a real gap).
- Recruiters have no query that shows an applicant's IC number. If they need it to verify documents, that needs a decision (an audited reveal, or a masked form).
- Reveal has no rate limit and no second approval.
- Document upload and download is now built (see the Documents report).
- The Playwright config and end-to-end flows are not set up yet; they need pages.

## Phase 5 report
Built:
- `lib/selection.ts`: pure scoring (fractions x weights), ranking and `computeFinalSelection`, plus a SHA-256 `selectionFingerprint` of the proposed result.
- `lib/selection-data.ts`: `evaluateFinalSelection` runs the Interview gate and computes the proposal; the preview and the confirming transaction both call it.
- `previewFinalSelection` (read-only, paginated, name and points only), `getSelectionSummary` (quota, held and free places, next waitlisted) and `listSelection` (offer state derived on read).
- `app/actions/selection.ts`: `finalizeInterview` (confirm with the fingerprint; recompute and compare inside the transaction), `respondToOffer` (accept or decline once, before the deadline day ends; accepting withdraws the applicant's other live applications), `promoteNextWaitlisted` (row-locks the intake; fails safely if no place is free, the applicant is no longer next, or the intake is completed).
- `lib/application-rules.ts`: `holdsPlace`, `freePlaces`, `checkOfferResponse`.
- Applicant progress now includes the derived offer state and deadline, never rank or scores.
- Tests: 75 unit and 52 integration. New ones cover the scoring formulas, tie-breaks, quota above passers, empty cohort, a stale preview being refused, exactly-once confirm under a triple submit, deadline day boundaries, NO_RESPONSE being derived and not stored, accept-withdraws-others, two simultaneous accepts yielding one, promotion races yielding one, a lapsed offer freeing a place, and a completed intake no longer promoting.

Not done / risks:
- All score fractions, W, and the 14-day offer window are PROPOSED (see decisions.md, Phase 5). Changing a formula only needs edits in `lib/selection.ts` and `lib/config.ts`.
- The preview computes the whole cohort in memory and slices the page; fine for a prototype, not for tens of thousands of applicants.
- Selected and waitlisted rows are written one by one in the confirm transaction (ranks differ); a large cohort would be slow.
- No "offer deadline near" notification (no scheduler).
- A declined or lapsed applicant stays at status SELECTED, as the spec says, so any future report must filter on the offer state, not just the status.

## Phase 4 report
Built:
- `lib/outcome.ts`: pure `deriveAptitude`, `deriveMedical` (height, BMI, fit for service), `derivePhysical` (three benchmarks), each returning the outcome and the failure reasons.
- `lib/stage-entry.ts`: pure `buildStageEntry`, an exhaustive switch over the five stages that turns validated input into the outcome and measurement columns.
- `lib/validation/stage.ts`: per-stage input union (zero run time and out-of-range values rejected; derived stages ignore any outcome the caller sends).
- `app/actions/stage.ts`: `enterStageResult` now covers all five stages, plus `flagStageResult`. Both go through one shared transaction (shared stage lock, current-stage check, remark rule, audit with field names only). `finalizeStage` now covers Verification, Aptitude, Medical and Physical; Interview is left to Phase 5.
- `getStageResultDetail`: the branch recruiter's view of one result's measurements (the only place medical values are readable).
- Migration `result_fit_for_service` adds the doctor's verdict column.
- Tests: 59 unit and 36 integration. New ones cover derivation at the thresholds, gender-specific benchmarks, a failed medical rejecting regardless of other scores, correcting a score, flag-keeps-measurements, wrong-stage entry, locking after finalize, branch isolation, and that no secret value reaches the audit log, notifications, worklist or the applicant view.

Not done / risks:
- Interview cannot be finalized and the intake cannot be completed until Phase 5 (final selection).
- The physical score fraction for ranking is undecided (see decisions.md, Phase 4).
- Medical fields (height, weight, doctor note) are stored as plain columns. They are kept out of lists, logs and audit text, but are not encrypted at rest, and the super_admin audited-reveal flow is Phase 6.
- The integration run prints a pg deprecation warning ("client.query() while already executing"). It comes from inside Prisma's own query interpreter on a single transaction connection, not from our code; harmless today but worth rechecking after a Prisma or pg upgrade.
- I removed one parallel query pair inside a transaction (apply) while looking for it.

## Phase 3 report
Built:
- `lib/pipeline.ts`: pure, unit-tested stage order, finalize gate (`checkFinalizeGate`, all blockers reported at once), finalize plan, flag-remark rule, and the applicant-visible stage status. `SUPPORTED_STAGES` is `["VERIFICATION"]`; Phase 4 widens it.
- `app/actions/stage.ts`: `enterStageResult`, `finalizeStage`, `setStageSchedule`. Finalize runs in one transaction: row-locks the stage and the intake's applications, re-checks the gate, advances passers (new PENDING result for the next stage), rejects failers with the stage recorded, locks the stage's results, writes notifications and one audit entry. Result entry takes a shared lock on the stage so it can't race a finalize.
- `lib/queries/stages.ts`: recruiter stage overview (counts, schedule, blockers per stage), paginated worklist (name only), and the applicant's own progress (passed/failed only after finalize, "TBA" schedule until set, no remarks or scores).
- `lib/codes.ts` gained a bulk code reservation for creating many results at once.
- Tests: 44 unit and 26 integration. New ones cover the full flag-resolve-finalize flow, locking after finalize, the close-date extension lock, exactly-once finalize under three concurrent calls, withdrawn applicants, branch isolation, schedules and the applicant's view.

Not done / risks:
- Result entry and finalize reject every stage except Verification (`stage_not_supported`) until Phase 4.
- Finalizing the last stage (Interview) is deliberately unsupported; it belongs to Phase 5 with final selection.
- Concurrency is tested for double-finalize only. A withdrawal racing a finalize is handled by locking the intake's application rows but has no dedicated test.
- Notifications are stored with a kind and the stage name; the message text catalogue arrives with the UI.
- Fixed a flaky Phase 2 test (a random id contained "99").

## Phase 2 report
Built:
- Pure, unit-tested rules: `lib/eligibility.ts`, `lib/intake-rules.ts` (visibility, overlap, edit locks, lifecycle guards), `lib/application-rules.ts` (offer derivation, active-application cap, withdraw), `lib/track-rules.ts` (exhaustive per-track switch), `lib/pagination.ts`.
- Zod schemas for intakes and profiles; intake criteria are validated per track (weights = 100, run time > 0, CGPA rules).
- Server Actions: `app/actions/intake.ts` (create, update, publish, complete, delete draft), `profile.ts` (save profile), `application.ts` (apply, withdraw). Each checks session, role and branch scope itself and writes an audit entry naming fields only.
- Apply locks the applicant's profile row (`FOR UPDATE`) so concurrent submits cannot exceed the cap of 2.
- Queries with filters and server-side pagination: public intake list (open/upcoming by default, closed behind `archive`), recruiter's branch intakes, applicant's own applications, applicants of one intake (name only).
- Migration: unique intake title per branch.
- Tests: 30 unit tests, plus 17 integration tests (`npm run test:integration`) against a separate `_test` database. They cover branch isolation, the locks, overlap warnings, eligibility rechecks, double submit, the concurrent cap, withdraw ownership and immediate deactivation.

Not done / risks:
- No UI: no page calls these actions yet; waiting for your frontend references.
- `completeIntake` exists but cannot succeed until Phase 3 can finalize the Interview stage.
- `pg` is imported directly by test setup; it is installed only as a dependency of the Prisma adapter.
- Several rules are PROPOSED readings (see docs/decisions.md, Phase 2); please confirm or correct them.

## Phase 1 report
Built:
- Next.js 16 / React 19 / TypeScript scaffold; Tailwind, ESLint, Prettier, Vitest, Playwright installed (Playwright not configured yet).
- `prisma/schema.prisma` plus two migrations: `init`, and `audit_append_only_and_checks` (audit trigger rejects UPDATE/DELETE; CHECK constraints for weights = 100, branch matches role, positive run times, date and age ranges).
- `auth.ts` (Auth.js credentials, JWT carries user id only), `lib/auth/authz.ts` (`requireUser`, `requireRole`, `requireRecruiter`, `assertBranchScope`; role, branch and active re-read from DB each call).
- `lib/`: db, config (cap 2, waitlist depth, rate limit), injectable clock, audit writer, atomic code generator, DB-backed login rate limiter, Zod auth schemas.
- `app/actions/applicant-signup.ts` server action (no UI yet).
- `prisma/seed.ts`: demo admin, one recruiter per branch, one applicant, 7 published intakes covering all three tracks across all three branches. Demo password for every account is in the seed file (fake data).

Verified: migrations applied, DB trigger and constraints block bad writes, credentials login returns a session, `tsc`, `eslint`, `next build` and `vitest` pass.

Not yet done / risks:
- next-auth is the v5 beta (`5.0.0-beta.32`), the only line that supports the App Router; pinned.
- Rate limiter (5 failures per 15 minutes) still has no automated test.
- No Playwright config or tests yet (arrives with the first UI flow).
- `npm audit` shows 5 high findings in the dev-only lint chain; not fixed (the suggested fix is a breaking downgrade).

## Next step
Every public page exists (find-your-fit added 2026-11-29). Applicant, recruiter and super admin screens were built without references: please review them, then applicant, recruiter and super admin screens (login/signup are built without a reference; review them). Then Playwright setup and end-to-end flows. Ask for the reference before each page.

## Open questions
See "Known unknowns" in CLAUDE.md.

## Feedback components
Built: `components/feedback/` (`Alert`, `Toast`, `ConfirmDialog`, `FeedbackProvider` with `useFeedback().confirm` and `.notify`, `ActionFeedback`, tokens in `app/globals.css`). All 15 forms and action buttons that showed a status line or used the browser's confirm now use them. Browser tests answer the modal through `confirmDialog` in `tests/e2e/helpers.ts`; 30 Playwright tests pass.
Notes: the dev server can serve stale CSS after `next build` runs against the same folder; restart `next dev` if styles look missing. Field-level validation messages under inputs are unchanged (plain red text). Toasts are announced politely and are not a substitute for the inline error, which stays until closed.
