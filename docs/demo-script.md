# Progress update recording (10 minutes, every page)

A screen recording, you talking alone. The supervisor has seen the system before, so this is a progress update: the UI overhaul, every page briefly, then the completion status. The words to say are in `docs/demo-talk-script.md`.

All accounts use the seed password `Demo-Passw0rd!` (in `prisma/seed.ts`). Fake data only.

| Role | Set A (first take) | Set B (spare, for retakes) |
|---|---|---|
| Applicant | `live.applicant@demo.atmjoin.test` | `live.applicant2@demo.atmjoin.test` |
| Recruiter (Army) | `recruiter.army@demo.atmjoin.test` | same |
| Super admin | `admin@demo.atmjoin.test` | same |
| Interview-stage intake (final selection) | Army Enlistment Drive **Nov 2026** | Army Enlistment Drive **Jan 2027** |
| Verification-stage intake (finalize gate) | Army Enlistment Drive **Dec 2026** | Army Enlistment Drive **Feb 2027** |

Each set: the Interview intake has 9 applicants with four stages finalized, interview results entered and selection not yet confirmed (quota 3, expect 3 selected and 2 waitlisted, the live applicant ranks first). The Verification intake is closed, with 2 passed, 1 flagged and 3 pending. The applicant applies to the open, seeded **Navy Enlistment Drive 2027** (no applications yet).

**Irreversible steps.** Confirming final selection and finalizing Verification cannot be undone. If a take of those segments goes wrong, switch the rest of the recording to Set B. To load Set B again if needed: `DEMO_SET=2 npx vitest run --config vitest.demo.config.ts` (a set that already exists is skipped).

**Never do these on camera**, they affect the demo accounts: deactivate or move `recruiter.army`, and fail a login 5 times on a demo email (it locks that email for 15 minutes).

## Setup
1. Close other heavy programs (the machine ran out of memory twice). Run the server in your own terminal so nothing stops it:
   `cd C:\Users\rampa\Projects\atmjoin`, `npx next build`, `npm start`. `.env` must have `AUTH_TRUST_HOST=true`.
2. Three browser windows or profiles at the same size (1080p), logged in: applicant (window 1), recruiter (window 2), super admin (window 3). Set the theme to System.
3. Click through every page once to warm them up.
4. Record the screen and the microphone (OBS or `Win+G`). Record one segment at a time, so a mistake only costs one segment, then join them. Pause a second at every page change; the viewer cannot ask you to slow down.
5. Move the cursor slowly and rest it on what you are describing. Roughly 10 seconds a page.

## Timeline (10:00)
| Time | Segment |
|---|---|
| 0:00 to 0:30 | Recap and headline |
| 0:30 to 2:00 | Public pages and login (1 min 30 s) |
| 2:00 to 3:30 | Applicant pages (1 min 30 s) |
| 3:30 to 6:45 | Recruiter pages and the core flow (3 min 15 s) |
| 6:45 to 7:15 | Applicant accepts the offer |
| 7:15 to 8:45 | Super admin pages (1 min 30 s) |
| 8:45 to 9:45 | Completion status |
| 9:45 to 10:00 | Close |

## 0:00 Recap and headline (30 s)
Landing page, hold for the whole recap.

## 0:30 Public pages and login (1 min 30 s)
Paths in brackets. About 10 seconds each.
1. Landing `/`, scroll once.
2. Branches `/branches`, open one branch `/branches/[slug]`.
3. Careers `/careers`, Tracks `/careers/tracks`, Intakes `/careers/intakes`: show the filters and the status colours.
4. Open **Navy Enlistment Drive 2027** (intake detail): requirements, benchmarks, schedule, click the location link (opens a map in a new tab; close it).
5. Eligibility `/eligibility`: overview, one track page, General, Medical and physical.
6. Guide `/guide`: How to apply, Five stages, Offers and waitlist, FAQ, Contact (a quick scroll on each).
7. Life in ATM `/life-in-atm`: Benefits, Stories.
8. Switch the theme: Light, Dark, System.
9. Login `/login`: glass card, click the eye icon. Signup `/signup`: type in the password to show the strength meter.
10. Shrink the window to phone width on the intake list, then restore.

## 2:00 Applicant pages (1 min 30 s)
Log in as the applicant (window 1).
1. On the Navy intake page click **Apply now** ("Your application was submitted.").
2. My applications `/applications`: stepper, status text, schedule line, Army card at Interview.
3. Profile `/profile`: the fields (date of birth and gender are the applicant's own).
4. Documents `/documents`: required documents, upload and replace.
5. Notifications `/notifications`: stage notifications, mark read.

## 3:30 Recruiter pages and core flow (3 min 15 s)
Window 2, recruiter.
1. Intakes `/recruiter/intakes`: filters, Stage column and stage filter, search "Army Enlistment Drive".
2. New intake `/recruiter/intakes/new`: show the criteria sections. Do not save. Open an existing intake's Overview and point at the **Locked** badges.
3. Open **Dec 2026** (Set A) and go to the Applicants tab: names only, open one applicant page (documents list).
4. **Stages** tab: progress strip. Click **Finalize stage** on Verification: the gate lists the blockers.
5. Open the Verification worklist: enter **Passed** for the 3 pending, resolve the flagged one with a remark (**Save result**), back on Stages click **Finalize stage** and confirm.
6. Open **Nov 2026**, **Selection** tab: preview, the proposal note, then **Confirm final selection** and confirm. Show Places, selected and waitlist, **Promote next**.
7. **Announcements** tab: show the post form (post one short announcement if you like).
8. **Analytics** tab for this intake, then `/recruiter/analytics`: charts in light or dark.

## 6:45 Applicant accepts (30 s)
Window 1: reload My applications, **Accept offer**, confirm. The Navy card shows Withdrawn.

## 7:15 Super admin pages (1 min 30 s)
Window 3.
1. Metrics `/admin/metrics`: charts, branch and track filters once.
2. Recruiters `/admin/recruiters`: filters, show the create form and the move/deactivate buttons. Do not submit; if a confirmation opens, cancel.
3. Audit log `/admin/audit`: filter once.
4. Settings `/admin/settings`: the application cap.
5. Sensitive data `/admin/sensitive`: enter an application code and a reason (at least 10 characters, no ID number in it) and reveal an IC number; hide it again. It is fake data.

## 8:45 Completion status (1 min) and 9:45 close (15 s)
Back to the landing page or a title card. Words in the talk script.

## If a take goes wrong
- Page slow or blank: stop, refresh, retake that segment.
- Login fails: you may have hit the rate limit (5 failures in 15 minutes per email); use an already logged-in window.
- You used up the selection or the Verification finalize: continue on Set B for the rest.
- Server gone: restart `npm start` in your own terminal.

## Likely questions (for notes, if the supervisor replies)
- **Why no corrections after finalize?** A v1 rule to keep results trustworthy. Documented as a known limitation.
- **Are the scoring rules real?** No, proposed assumptions in `docs/decisions.md`; a formula change only touches `lib/selection.ts` and `lib/config.ts`.
- **Two recruiters promoting the same waitlisted person?** A row lock inside one transaction; integration tested.
- **Branch isolation?** Every Server Action checks session, role and branch scope; the session is re-read from the database each request.
