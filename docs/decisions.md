# Decisions log

Each entry: date, decision, status (CONFIRMED by project owner / PROPOSED assumption).

## 2026-10-23
- Stack: Next.js App Router + Prisma + PostgreSQL, Server Actions for writes. CONFIRMED.
- Roles: applicant, recruiter (one branch), super_admin. Visitors are not a role. CONFIRMED.
- Tracks: OFFICER, ENLISTMENT, SPECIALIST; same five stages for all. CONFIRMED.
- Intake model: recruiters open any number of intakes per branch (replaces the earlier fixed 6 branch x track intakes). CONFIRMED.
- Applicant signup: plain email + password. No email OTP, no email service. CONFIRMED.
- FLAGGED results block stage finalize until resolved with remark + audit entry. CONFIRMED.
- No corrections after finalize in v1; a late Interview error is a known limitation. CONFIRMED.
- Specialist track: officer-like rules (degree, min CGPA, academic = CGPA/4.0), single interview date/venue per intake. PROPOSED.
- Max age defaults: officer 30, enlistment 25, specialist 35, editable per intake. PROPOSED.
- Waitlist depth W is a config constant, default W = quota N. PROPOSED.
- Applicants do not see scores, only outcome, rejection stage, schedule, offer. PROPOSED.
- Application cap = 2 active applications, config constant. PROPOSED (unconfirmed ATM rule).
- Reporting-day attendance, MFA, BM translation, in-app-only notifications: out of v1 / deferred. CONFIRMED.
- Unit test framework: Vitest. CONFIRMED.

## 2026-10-23 (Phase 2)
- Age is measured on the application date, not the intake close date. PROPOSED.
- A higher qualification may apply to a lower-education intake (a degree holder can apply to enlistment). PROPOSED.
- Enlistment intakes: minimum education SPM or DIPLOMA, no CGPA. Officer and specialist: DEGREE with a minimum CGPA. Enforced when an intake is saved. PROPOSED (see Specialist entry above).
- Once any application exists, only these may change: title, quota, location, close date. Track, criteria and the open date are frozen. The close date may not be extended after Verification is finalized (it may still be shortened). PROPOSED reading of "dates can be extended or the intake closed".
- Intake titles are unique per branch, case-insensitive (database unique index). PROPOSED reading of "a distinct title is required".
- Overlap warning: same branch, same track, PUBLISHED intakes whose date ranges overlap (touching counts). The recruiter must acknowledge to proceed. PROPOSED.
- One application per applicant per intake for life: a withdrawn applicant cannot reapply to the same intake (the unique index enforces it). PROPOSED.
- Applicant IC numbers are stored as 12 digits without dashes. PROPOSED.
- Integration tests use a separate `<database>_test` database, created and migrated automatically.

## 2026-10-23 (Phase 3)
- Verification is decided by hand: the recruiter sets PASSED / FAILED / FLAGGED per applicant. No automatic document checking. CONFIRMED by the spec (assessments are offline).
- Setting a flag needs a remark, and resolving a flag needs a remark. Remarks live on the result and are never copied into the audit log. PROPOSED reading of "with a remark and an audit entry".
- Re-entering the same outcome is rejected as a no-op so the audit log only records real changes. PROPOSED.
- Applicants only see a stage outcome after the recruiter finalizes that stage for the whole intake; before that it reads "in review". Flagged results also read "in review". PROPOSED.
- Applicants never see remarks. PROPOSED.
- Finalize notifies every applicant who was at the stage (passed or rejected) in-app; setting a schedule notifies applicants currently at that stage. PROPOSED.
- Verification can only be finalized the day after the close date (today > close date), since the close date is inclusive. CONFIRMED by the spec.
- A recruiter may enter a result while the intake is still open or after it closes, up to finalize. PROPOSED.

## 2026-10-23 (Phase 4)
- Aptitude, Medical and Physical results are entered as measurements; the system derives PASSED or FAILED from the intake's criteria. The caller cannot send an outcome for these stages. CONFIRMED by the spec ("outcome derivation" in pure functions).
- Aptitude passes at score >= the intake's pass score (inclusive). PROPOSED.
- Medical passes only if height >= minimum, BMI within the intake's range (both inclusive, BMI = kg / m^2 unrounded) AND the doctor marks the applicant fit for service. The fit-for-service verdict is a new field so a doctor can fail an applicant on grounds other than height and BMI. PROPOSED.
- Physical passes only if all three benchmarks are met (run time <= limit, push-ups and sit-ups >= minimums), using the benchmark for the applicant's gender from their profile. Limits inclusive. PROPOSED.
- Interview is decided by the panel: the recruiter enters the score (0-100) and PASSED or FAILED. There is no interview pass score on the intake. PROPOSED.
- Flagging is a separate action for every stage; it keeps any measurements already entered. Resolving a flag means re-entering the result with a remark. CONFIRMED by the spec; the mechanism is PROPOSED.
- Entering the same measurements again is a no-op; correcting a measurement before finalize is allowed and re-derives the outcome. PROPOSED.
- Scores (aptitude, interview) are stored for final selection but are not shown to applicants. PROPOSED, as before.
- The physical score fraction used for ranking is NOT decided yet; it is a Phase 5 item. The benchmarks only give pass/fail thresholds, so a ranking formula needs a "full marks" target or another assumption.

## 2026-10-23 (Phase 5)
- Score fractions (all PROPOSED, not ATM rules): academic = CGPA / 4.0 for officer and specialist, full marks for enlistment; aptitude = score / 100; interview = score / 100; physical = mean of three ratios against the intake benchmark (run = benchmark time / actual time, push-ups and sit-ups = actual / minimum), each capped at 1.5x, then divided by 1.5. Meeting every benchmark exactly scores 0.667; 1.5x or better on all three scores 1.0. A benchmark minimum of 0 counts as the ceiling for that component.
- Points = fraction x the intake's weight, rounded to 6 decimals. Medical carries no weight. Ranking: total points, then aptitude points, then application order. CONFIRMED by the spec; the fractions above are not.
- Waitlist depth W = quota (config constant). Offer window = 14 days (config constant, date-only, whole deadline day counts). PROPOSED.
- Applicants who fail the Interview, and applicants who pass but are not ranked inside quota + waitlist, are REJECTED with rejectedAtStage = INTERVIEW. PROPOSED. SUPERSEDED 2026-12-03: see "Not ranked is not a failed stage".
- Confirming final selection requires the fingerprint returned by the preview; it is the explicit confirmation. The selection is recomputed inside the finalize transaction and refused (`preview_changed`) if the fingerprint differs. CONFIRMED by the spec.
- Accepting an offer withdraws the applicant's other IN_PROGRESS, WAITLISTED and SELECTED applications, at any stage including Interview. This is a system withdrawal, separate from the voluntary "before the interview stage" rule. PROPOSED reading.
- Declining keeps the application at status SELECTED with offerResponse DECLINED, as in the spec; the place is freed by the derived rule, not by a status change.
- Promotion is by waitlist rank. A recruiter may name the applicant they expect to promote; if that applicant is no longer next the action fails safely. Promotion requires the intake to be PUBLISHED; a COMPLETED intake no longer promotes. PROPOSED.
- "Offer deadline near" notifications are not generated (no scheduled job); the UI can derive the warning from the deadline. PROPOSED.
- Applicants never see their rank, points or scores.

## 2026-10-23 (Phase 6)
- The super_admin creates recruiter accounts with a temporary password it hands over. There is no password reset in v1 (CONFIRMED out of scope), so a forgotten recruiter password is not recoverable in the app. PROPOSED stopgap: none; flagged as a gap.
- Super_admin manages recruiters only: create, move to another branch, deactivate, reactivate. It cannot touch applicants or other super admins, and super_admin accounts are created only by seeding. PROPOSED.
- Branch changes and deactivation take effect on the recruiter's next request, because the session is re-read from the database. CONFIRMED by the spec.
- Reading an applicant's IC number or Medical values is possible for the super_admin only through `revealApplicantIc` / `revealApplicantMedical`, which require a reason of at least 10 characters that contains no IC-shaped number. The audit entry is written in the same transaction as the read and records the reason and target, never the value. CONFIRMED by the spec ("audited reveal").
- Recruiters read Medical values for their own branch through the result detail view without a reveal, since they enter them. IC numbers are not exposed to recruiters by any query yet; whether recruiters need them is an open question. PROPOSED.
- Cross-branch metrics are counts only: intakes by status, applications by status, in-progress by stage, and offer states with NO_RESPONSE derived. PROPOSED.
- The audit log view is super_admin only, newest first, filterable by action prefix, entity type, actor role and Malaysia-time date range. PROPOSED.
- Announcements are plain text posted to one intake (title 3-120, body up to 2000). They notify applicants whose application is IN_PROGRESS, WAITLISTED or SELECTED; rejected and withdrawn applicants are not notified and no longer see them. Drafts cannot be announced to. PROPOSED.
- Notifications carry a kind and small params only (for example the announcement id); message text will come from a central catalogue with the UI.

## 2026-10-23 (Documents)
- Storage is local disk under `STORAGE_DIR` (default `./storage`, git-ignored), outside the web root. Files are saved under a random 32-hex key; the user's file name is kept only as display text. CONFIRMED by the owner ("sure" to local disk).
- Allowed types: PDF, JPEG, PNG, decided from the file's first bytes, not its name or declared type. Maximum 5 MB per file and 10 files per applicant. CONFIRMED by the owner (defaults accepted).
- Documents are checked at Verification, not required to apply. The recruiter's Verification worklist lists each applicant's missing required documents; the system does not block PASSED on them. CONFIRMED by the owner.
- Required kinds for every track: IC copy, academic certificate, photo. PROPOSED.
- A new upload of IC copy, certificate or photo replaces the previous one; "other" may repeat. PROPOSED.
- Once any live application (in progress, waitlisted or selected) has passed Verification, existing documents can no longer be replaced or deleted, because they are the verified evidence. New documents can still be added. PROPOSED reading of "locking uploads once Verification is finalized", chosen because the profile is shared across an applicant's applications.
- Who may open a document: its owner, and recruiters of a branch the applicant has applied to. Super admins cannot, since an IC copy is as sensitive as the IC number; an audited document reveal could be added if needed. Everyone else, and missing files, get the same 404. PROPOSED.
- A recruiter opening an applicant's document is audited (document, recruiter, time; no file name). Owners opening their own are not. PROPOSED.
- Images are served inline; PDFs are served as downloads, with `nosniff`, `no-store` and a sandbox CSP. PROPOSED.

## 2026-10-25 (Public UI port)
- The public pages were copied (not moved) from the owner's reference app `atmjoinui` into `app/(public)`; the reference folder is never edited. The navbar and footer shell is the layout for all public pages. CONFIRMED by the owner.
- Enlistment has no CGPA: SPM or Diploma, full academic marks when the minimum education is met. Public copy corrected. CONFIRMED by the owner.
- Age limits stay per intake (defaults 30/25/35 are editable). Public track pages say the range is shown on the intake. CONFIRMED by the owner ("make it flexible").
- The cap on active applications is now a super_admin setting (`SystemSetting` key `application_cap`, range 1-10, audited with the field name only). Until set, the config default of 2 applies. The change applies to the next apply; existing applications are untouched. Public text must not hard-code "2". CONFIRMED by the owner.
- Public pages read live PUBLISHED intakes from the database; the status chips are Open, Opening soon and Closed (Closed is the archive filter). Intakes are ordered by close date, soonest first. Days left use the injectable clock. The Closed chip is an addition to the reference design. PROPOSED.
- An intake's single location string is shown as base (text before the first comma) and area (the rest). PROPOSED.
- Colours are tokens in `app/globals.css`; the theme is `data-theme` on `<html>`, set by an inline script before paint (default system, saved in localStorage). `lucide-react` added with the owner's approval.

## 2026-10-25 (Re-applying)
- An applicant who withdrew may apply to the same intake again for as long as it is open (published and within its dates). Once the close date passes they cannot. The earlier application stays on record as WITHDRAWN; the new one gets its own code and a later order number, so it joins the end of the tie-break order. CONFIRMED by the owner.
- Enforced by a partial unique index on (applicantId, intakeId) where status is not WITHDRAWN (migration `one_live_application_per_intake`); the apply action checks the same rule. The cap of active applications still applies, since a withdrawn application is not active.

## 2026-10-26 (Alerts, toasts and confirmations)
- The owner's snippets in `alerts/` (light and filled alerts, a toast, a confirmation modal) are the design for every message and confirmation. They are copied into `components/feedback/`, not moved; `alerts/` stays as the reference and is excluded from type checking and linting.
- Colours are tokens (`--alert-error`, `--alert-success`, `--alert-warning`, each with a text colour that has light and dark values) so message text passes contrast. Success keeps the owner's blue. The warning tone (amber) and the check icon for success are my additions in the same style.
- Where each is used: results of forms and actions appear as inline alerts under the action (errors in red, success in blue); success of an action whose screen changes afterwards (withdraw, offer answers, finalize, confirm selection, publish, remove) is also a toast; every irreversible or consequential action asks first in a modal (native `<dialog>`: focus stays inside, Escape cancels, focus starts on Cancel). The browser's own confirm dialog is no longer used.

## 2026-10-30 (Open and close times)
- Intakes now have an open date-time and a close date-time (`opensAt`, `closesAt`, `timestamptz`), entered and shown in Malaysia time to the minute. Both are required; the form defaults to 00:00 opening and 23:59 closing. CONFIRMED by the owner. Existing intakes were migrated to 00:00 open and the end of 23:59 close on their old dates, so their behaviour is unchanged.
- The close time covers its whole minute (stored as :59.999): an intake closing at 17:00 still accepts applications until 17:00:59.
- Close time must be after the open time (equal times are rejected).
- Verification can be finalized as soon as the close time has passed, no longer only on the day after the close date. This supersedes the 2026-10-23 rule. CONFIRMED by the owner.
- Unchanged: the open time is frozen once applications exist; the close time cannot be extended after Verification is finalized (a later time on the same day counts as an extension); overlap warnings compare the full date-times (touching counts). Offer deadlines stay date-only (end of that day).
- Days left are still whole Malaysia calendar days; "closes today" shows until the close time, then "Closed".

## 2026-10-30 (Stage filter on the intake list)
- An intake's current stage is the first of the five stages that is not finalized; "Finished" once all five are. Drafts have no stage. It is derived on read, with no stored field. PROPOSED (the spec has no rule for it).
- The recruiter intake list can filter by this stage (combined with status, track and search) and shows it on each non-draft row.

## 2026-10-30 (Stage states on the Stages page)
- Each stage on the recruiter Stages page is Finalized (lock icon: results and schedule are locked), Current (the first stage not finalized, only on a published intake) or Upcoming. A draft has no current stage. PROPOSED.
- Upcoming stages do not offer Finalize; they say the previous stage must be finalized first. The finalize gate itself is unchanged.

## 2026-10-30 (Recruiter analytics)
- Recruiters get analytics in two places: an Analytics page for their own branch (`/recruiter/analytics`, linked from the menu) and an Analytics tab inside each intake. The super admin's cross-branch counts are unchanged. CONFIRMED by the owner.
- Charts use `recharts` 3.10.1 (pinned); the owner chose a chart library over plain CSS bars. It is loaded only by the analytics components.
- Counts only: no names, IC numbers, scores or medical data are queried. Withdrawn applicants are left out of the stage funnel but counted in the application totals. A rejection with no recorded stage is shown as "Final selection". PROPOSED.
- "Places held" = selected applicants whose offer is pending or accepted; a pending offer past its deadline is no response (derived on read, as everywhere else).
- Every chart has a text summary and a "View as table"; outcome colours are the fixed status colours and always come with a word.

## 2026-10-30 (Super admin charts and branch filter)
- `/admin/metrics` now has charts and a branch filter: all branches (default), a chosen subset (comparison) or one branch (its own funnel, rejections, applications over time and offers). The selection is the `?branches=ARMY,NAVY` URL parameter; a junk or empty value shows every branch. CONFIRMED by the owner.
- From the all-branches view, clicking a branch focuses on that branch; after that, clicking adds or removes branches, and removing the last one returns to all. PROPOSED.
- Each branch keeps one fixed chart colour (Army aqua-green, Navy blue, Air Force orange). The branch brand colours failed the palette validator's lightness gate (navy is too dark), so validated categorical colours are used instead. They never double as status colours.
- The existing per-branch count lists stay below the charts as "Numbers by branch", for the selected branches. Counts only: no personal data, and recruiters and applicants are refused by the query.

## 2026-10-30 (Branch colours in the super admin charts)
- The super admin charts now use the real branch hues instead of the stand-in colours: Army green, Navy blue, Air Force sky blue. They are stepped per mode until the palette checker passes: light `#15803d` / `#2549b8` / `#1f9fe0`, dark `#1f9d55` / `#7570e6` / `#1ba1cc`. On dark, Navy turns periwinkle because a deep navy cannot be told apart from sky blue on a dark background (every blue pair tried fell under the normal-vision floor). CONFIRMED by the owner. Supersedes the stand-in colours in the entry above.
- In the one-branch view the branch colour draws the applications-over-time line and edges the tiles and chart cards; the rejections bars stay neutral grey so Army's green never reads as "good"; funnel and offers keep the reserved status colours. CONFIRMED by the owner.

## 2026-10-30 (Year filter on the super admin metrics)
- `/admin/metrics` is shown for one year at a time, defaulting to the current year (Malaysia time), with "All years" as an option. An intake belongs to the year it opens in (the same year as in its code, and stable because the open time is frozen once applications exist), and all of its applications, results and offers follow it. Year boundaries are midnight on 1 January in Malaysia time. CONFIRMED by the owner.
- The picker is a single dropdown (years that have intakes, plus the current year and the one shown, newest first), not a chip per year, so it stays one size as years accumulate. The year and the branch filter keep each other's value when changed. PROPOSED.

## 2026-10-30 (Logout asks first)
- Choosing Logout in the account menu or the mobile menu opens the same confirmation modal as the other consequential actions ("Log out?"), and only a confirm ends the session; Cancel keeps it. PROPOSED.

## 2026-10-30 (Track filter on the super admin metrics)
- `/admin/metrics` can be narrowed to one track (Officer, Enlistment or Specialist) with a Track dropdown beside the Year dropdown; "All tracks" is the default. It filters by the track of the intake, combines with the branch and year filters, and applies to the tiles, charts and count lists. A junk or missing value means all tracks. CONFIRMED by the owner.
- One track at a time, not a multi-select, and no side-by-side comparison of tracks yet. PROPOSED.
- Year and Track share one form, so changing either keeps the other (and the branch choice); the form sends every dropdown, so a URL can carry `track=all`, which means the same as no value.

## 2026-10-30 (Login and signup: full poster, glass card, password twice)
- `/login` and `/signup` show the poster as a full-page background on every screen size, with the form in a centred liquid-glass card (blurred, saturated backdrop; light rim and sheen). The card is the same in both themes, with light text on a dark tint, because the picture is what sits behind it. The layout was directed by the owner (centred card chosen over left or right).
- People whose system asks for less transparency (for example Windows with "Transparency effects" off, as on the owner's PC) get the same frosted card with a denser tint, not a flat one. Browsers without backdrop-filter get a solid dark card. Text contrast on the glass was measured on screenshots: at least 7.3:1 for white and 5.6:1 for the softer text, worst case.
- Signup asks for the password twice. The two must match, checked in the form for quick feedback and again on the server (the action returns `mismatch` and creates no account). CONFIRMED by the owner.
- Both forms are submitted by a handler instead of a React form action, because React empties every field after an action finishes, which wiped the email and password after a mistake.

## 2026-10-30 (Password strength meter on signup)
- Signup shows a strength meter under the password field, scored with zxcvbn (`@zxcvbn-ts/core` 4.2.0, `language-common` 4.1.3, `language-en` 4.1.1, pinned; added with the owner's approval). Four levels (Weak, Fair, Good, Strong) from zxcvbn's 0-4 score, written out as well as coloured, with one line of advice. CONFIRMED by the owner.
- It is advice only: it never blocks the form, and the server's 10-character minimum stays the only rule. A password built from the person's own email is scored lower. Scoring happens in the browser; the password is not sent anywhere for it. PROPOSED.
- The library and its dictionaries (about 1.6 MB uncompressed, about 0.8 MB gzip) are fetched the first time something is typed in the password field, on `/signup` only; `/login` and the other pages are unchanged.
- The advice sentences come from the library's own English pack (the library's way of localising); labels and wrapper text are in `lib/messages/en.ts`, so a Bahasa Malaysia pack can be added next to both later.

## 2026-10-30 (Show/hide password button)
- Login and signup password fields (and Confirm password) get our own eye button (`components/auth/PasswordField.tsx`). Chrome and Firefox have no built-in reveal button and Edge has one that comes and goes with focus, so the same behaviour is built in once. Edge's own (`::-ms-reveal`) is hidden on the glass cards so there is never a second eye.
- The button is a real `<button type="button">` labelled "Show password" / "Hide password" (`aria-pressed`), keyboard focusable. Each field toggles on its own. It reuses the existing `--glass-fg` / `--glass-muted` tokens, so no new colours.
- Playwright selectors for the field now use `getByLabel("Password", { exact: true })`, because the button's label also contains "password".

## 2026-10-30 (Light glass on the login and signup card)
- The card follows the site theme instead of having its own toggle: Light is frosted white with dark ink, Dark is the dark glass, System follows the device. The navbar theme toggle switches the card with it, so there is no second control and no extra saved setting.
- Only the `--glass-*` tokens changed (light values on `:root`, the dark values in the dark and system-dark blocks). Components are untouched apart from the focus ring: the site-wide `:focus-visible` rule in `site.css` already draws a black ring on light and a white one on dark, so no separate glass focus token was added. The eye button gets an inside ring (`.auth-reveal`) because it is flush with the field edge.
- Contrast was checked by calculation against a mid-tone and a bright poster behind the card: text 7.5:1 or better, danger text 5.2:1, field border 3.6:1, meter segments 3.1:1 or better. The error red (`#991b1b`) and the Weak segment (`#b91c1c`) were darkened from the first try, which fell below 4.5:1 and 3:1 on mid-tone areas. Every strength level also keeps its written label.

## 2026-10-30 (The alerts/ reference folder is removed)
- At the owner's request the untracked `alerts/` folder of reference snippets was deleted. `components/feedback/` is now the only source for alerts, toasts and confirmations, and the exclusions for `alerts` in `tsconfig.json` and `eslint.config.mjs` are gone. The 2026-10-26 entry above stays as history.

## 2026-10-30 (More see-through glass, and a lighter tint when the device asks for less transparency)
- The owner asked for lower opacities than the usual readable ones and approved this set after seeing it live: light glass white 45% (was 64%), dark glass 35% (was 50%), muted text 88% in both. The fallback for `prefers-reduced-transparency` (Windows "Transparency effects" off), which looked almost solid, is white 62% and dark 58% (was 92% and 86%), keeping the blur, so it stays denser than the normal tint but the poster shows through.
- Light-card error red is now `#7f1d1d` and the strength segments `#991b1b`, `#9a3412`, `#3f6212`, `#166534`, darkened because the lighter tint lowered their contrast. Calculated contrast over a mid-tone poster: heading 8.8:1, muted 7.2:1, error text 4.7:1, field border 3.3:1, meter segments 3.3:1 or better; the dark card is 8.1:1 for the heading.
- Known limits: over the darkest poster patches the light card's field borders and meter segments drop under 3:1 (each level still has its written label), and over a pure white patch the dark card's text would be too faint; the poster has neither behind the card. Going back is a token edit in `app/globals.css`: light 0.64 / 0.75, dark 0.50 / 0.72, muted 0.80 / 0.82.

## 2026-11-29 (Circle reveal when switching theme)
- The theme toggle uses the browser's View Transitions API: the new theme grows as a circle from the toggle button over 0.55 s. No dependency. Browsers without the API switch instantly.
- At the owner's request it also plays when the device asks for reduced motion. It is a single short reveal the user starts themselves; WCAG 2.3.3 (animation from interactions) is AAA, above the project's AA target. To restore the skip, check `prefers-reduced-motion: reduce` in `toggleTheme` in `components/site/SiteNavbar.tsx`.

## 2026-11-29 (Find Your Fit quiz: questions and scoring, PROPOSED)
- Owner approved the draft. Track questions are facts: age group (under 18, 18-25, 26-30, 31-35, over 35), highest education, CGPA band (below 2.50 or 2.50+, only for a degree), and a role preference (officer, enlistment or specialist). Branch questions are preferences: workplace, interests (up to 2), time away from home, team style. Each option gives points to branches; every branch can score at most 9, so the percentages compare fairly.
- Track fit reuses `lib/track-rules.ts` (education rule, PROPOSED maximum ages) with a minimum age of 18 and a minimum CGPA of 2.50, the seed defaults; a real intake may set its own, so the result says "on paper".
- Ranking: percent, then the workplace answer, then the fixed order Army, Navy, Air Force. The suggested track is the preferred one if eligible, else the first eligible in the order Officer, Enlistment, Specialist, else none.
- The percentage shows how well the answers match a branch, not a chance of selection. Answers stay in the browser; nothing is stored. Pure logic in `lib/fit.ts`, tests in `lib/fit.test.ts`.

## 2026-11-29 (Find Your Fit photos)
- At the owner's request the quiz uses its own photos, not ones shown elsewhere on the site. All are public domain (works of the U.S. military) from Wikimedia Commons, the same rule as `public/hero`. Files in `public/fit/`:
  - `recruits.jpg` (start page): "Roadmap for Success- Washington National Guard senior enlisted team visits Malaysia, Thailand to talk NCO development (9050553).jpg" (a Malaysian Army recruit at the Army Basic Training Centre, 2025). It replaced a first pick, the sail-training ship KLD Tunas Samudera, at the owner's request for a recruits photo. On desktop the start card sits on the left so the recruit stays in view. The background stays still during the questions (no timed slideshow: it would distract from reading and need a pause control under WCAG 2.2.2) and changes only on the result, to the suggested branch.
  - `army.jpg`: "Keris Strike 26- U S Army, Malaysian Army conduct live fire exercise (9819740).jpg" (Malaysian Army, 6th Royal Artillery Regiment).
  - `navy.jpg`: "US Navy 060524-N-3392B-005 Two rigid-hulled inflatable boats (RHIB) transporting 16 Royal Malaysian Navy sailors from the Corvette Kasturi (FSGH 25) ...".
  - `air-force.jpg`: "Royal Malaysian Air Force S-61A-4 Nuri.jpg".
- Photos mainly of U.S. personnel were left out. The footer stays on this page like every other public page.

## 2026-11-29 (Smoother navbar slide, also with reduced motion on)
- The hide-on-scroll navbar slides with two curves: showing takes 0.45 s and settles gently, hiding takes 0.35 s and eases in and out (it used to leave at full speed). CSS in `components/site/site.css` (`.nd-header`).
- At the owner's request the slide also plays when the device asks for reduced motion, like the theme circle (2026-11-29). It is a short movement the user's own scrolling starts. To restore the old behaviour, add `.nd-header` back to the `prefers-reduced-motion` rule in that file.

## 2026-11-29 (Backgrounds for the "Ready to apply?" and "Need help?" strips; button colour fixes)
- "Ready to apply?" (`ApplyStrip`): dark digital camo, the same in both themes, with a yellow top edge. Four close olive tokens (`--camo-1..4`) keep white text above 12:1 on every patch. "Need help?" (`NeedHelp`): faint topographic contour lines (`--topo-line`) on the light strip, so the page bottom does not turn into one dark block between the camo and the footer. No photos: the strips repeat on about ten pages and the owner wants images not to repeat.
- Both patterns are colour-free SVG masks in `public/camo/` and `public/topo/`, made by `scripts/generate-patterns.mjs` (fixed seed, same output every run) and filled with the tokens, so the colours stay in the theme and the HTML stays small.
- Fixes found on the way: on a dark band, buttons must set only the variables that differ (`--fg`, and `--bg` for the solid button); `--accent: var(--accent)` is a self-reference that makes the variable invalid and dropped the yellow on the "Find your fit" band. Icons inside outline wipe buttons now turn dark on the yellow hover like their label.

## 2026-11-29 (Privacy policy page)
- `/privacy`, linked from the footer. No reference design, so at the owner's agreement it reuses the guide pages' title band, then one reading column: an "On this page" list and twelve numbered sections. Content in `components/legal/privacyData.ts`; it describes only what the portal really does (fields stored, who can see them, cookies, audit log), so it must change when those do.
- Voice (owner chose option B): "we" is the portal, not the ATM. A notice in the title band says ATM Join is a final-year student project, not an official Malaysian Armed Forces website, and holds sample data only, so the page cannot be taken for a real ATM policy.
- Law: the Personal Data Protection Act 2010 generally does not apply to federal government bodies, so the page says data is handled "in line with the principles of" the Act rather than claiming the Act applies.
- Retention: "as long as needed for recruitment and as the law requires", tagged "To be confirmed by ATM". PROPOSED; added to the known unknowns.
- Privacy requests (copy of data, corrections the applicant cannot make, closing an account) go through `/guide/contact`; the page says the portal cannot do these itself yet.

## 2026-11-29 (Accessibility statement)
- `/accessibility`, linked from the footer. Same layout and voice as the privacy policy: both pages now render through `components/legal/LegalPage.tsx` (title band, prototype notice, contents list, numbered `LegalSection`s), with content in `components/legal/accessibilityData.ts` and `privacyData.ts`.
- Target stated: WCAG 2.1 AA, "partly meets", not independently tested. The statement lists only features that exist (theme modes, keyboard focus outline, labels and live messages, slideshow pause, password show/hide, colour plus words, chart summaries and tables, reduced motion and transparency).
- Known issues it lists: no "Skip to main content" link (WCAG 2.4.1, level A; not yet built), the theme circle and navbar slide still play with reduced motion (owner's choice), faint field borders and strength bar over the darkest poster patches, uploaded scans are images, English only. Testing so far: keyboard, phone and desktop widths, both themes, calculated contrast; no automated checker (axe) and no testing with assistive-technology users. When an issue is fixed, update the statement.

## 2026-11-29 (Sitemap page)
- `/sitemap`, linked from the footer: the shared title band (`components/legal/LegalHero.tsx`, also used by `LegalPage`), without the prototype notice since it states nothing. Groups of links in a grid (four columns on desktop, one on a phone).
- Built from the navbar menu, which moved from `SiteNavbar.tsx` to `components/site/menu.ts` (a plain module, so a Server Component can read it). Every menu section with subpages is a group with a linked heading; then "Your account" (log in, sign up) and "This site" (home, privacy policy, accessibility, sitemap). Home sits under "This site" because it has no subpages.
- Signed-in pages and intake detail pages are left out: visitors cannot open the first, and the second change all the time (they are reached from the intake list).
- No `sitemap.xml` for search engines: the prototype is not meant to be indexed.

## 2026-11-29 (Skip link)
- "Skip to main content" (WCAG 2.4.1, level A) is the first Tab stop on every page: `components/site/SkipLink.tsx`, rendered by `SiteFrame`, text in `lib/messages/en.ts`. Hidden until focused, then a yellow button (`--accent` / `--on-accent`) in the top-left corner above the fixed navbar. Nothing changes for mouse and touch users.
- Both layouts give `<main>` the id `main-content` and `tabIndex={-1}`, so following the link moves keyboard focus into the content, not only the scroll position. `site.css` drops the focus outline on that element only, so no frame appears around the page body after the jump.
- Removed from the accessibility statement's known issues, and listed under "What you can do".

## 2026-11-29 (A page for each people story)
- The "Read their stories" buttons link to `/life-in-atm/stories/[slug]`, which now exists for all 12 people (statically generated; unknown names give a 404). No reference design, so it follows the branch pages: a photo hero with the service logo and colour bar, name, role and their quote; then one reading column ("Why I joined", "What my work looks like", "My advice to you"), links to the branch and its intakes, up to three more stories from the same service, and the "Ready to apply?" strip.
- The people, their words and the photos are placeholders. Each page shows a "Sample story" notice saying so, and that the photo does not show the person named. The text avoids facts about real ATM training and rules. Content in `components/life/storyDetails.ts`; a unit test checks every story card has its page text.
- Open content question: the People stories page intro says "Real people, real careers", which the placeholder stories do not support yet.

## 2026-11-29 (Per-intake requirements, Phase A: backend)
- Applicants keep one profile and apply per intake. The apply form is pre-filled from the profile only (not from earlier applications). CONFIRMED by owner.
- Recruiters choose extra requirements per intake from a fixed catalogue, each required or optional. No free-form custom questions in v1 (future work). CONFIRMED by owner.
- Submitted answers can't be edited. To change them the applicant withdraws and applies again, as with the rest of an application. CONFIRMED by owner.
- On submit, answers that differ from the profile are written back to it automatically (the form will say so). Identity fields (name, IC, date of birth, gender, citizenship) are changed only on the profile page. PROPOSED by Claude, accepted by owner ("proceed").
- The core profile and the three core documents (IC copy, academic certificate, photo) stay fixed for every intake and are not catalogue items. Core documents are still checked by the recruiter at Verification, not at apply, so existing intakes and flows behave as before. PROPOSED.
- Catalogue (PROPOSED from general Malaysian public-sector forms, not a confirmed ATM list): documents (SPM certificate, diploma or degree transcript, MUET result, driving licence, professional certificate, birth certificate) and information (next of kin, marital status, SPM results by subject, field of study, driving licence classes, declarations, sports and co-curricular activities). Defined in `lib/requirements.ts`, one Zod schema per information item.
- Catalogue answers are stored as data only. None of them feeds eligibility yet (e.g. SPM subject credits, marital status); that is future work.
- Requirements are frozen once an intake has any application (including withdrawn ones) or is completed, like the criteria. An unchanged list is still accepted.
- Next of kin and declarations are sensitive: the recruiter sees them masked and reads them through an audited reveal (reason of at least 10 characters; the audit entry names the item, never the value). Super admins cannot see answers at all, as with documents.
- Changed from the plan: a document a submitted application refers to is not blocked from deletion. Replacing or removing it hides it from the applicant's library (`supersededAt`) and keeps the row and file as the record of what was submitted. Documents no application refers to are deleted as before. The existing lock after Verification is unchanged.
- An optional item can be left blank by sending null, even when the profile has a saved value. A required item left out of the form falls back to the saved profile value.
- The database rejects UPDATE and DELETE on submitted answers and document links (trigger), and keeps file items and typed answers apart (CHECK constraints).

## 2026-11-29 (Per-intake requirements, Phase B step 1: recruiter editor)
- Requirements are edited in a "What applicants must provide" section at the end of the intake form (no reference; built in the form's own style). One dropdown per catalogue item: Not needed / Optional / Required, grouped as extra documents and extra information. The intro lists what every intake already needs. Owner approved the approach.
- Requirements are saved with the intake in the same transaction (`createIntake` / `updateIntake` take `options.requirements`). The separate `setIntakeRequirements` action from Phase A was removed. Leaving requirements out of an update keeps the stored list. The form leaves them out while they are locked, which is the same condition as the criteria lock.
- Next.js and eslint-config-next upgraded from 16.4.2 to 16.4.6 (patch release that fixes the security advisory). CONFIRMED by owner.

## 2026-11-29 (Per-intake requirements, Phase B steps 2 and 3)
- The verified-evidence document lock (no replacing or removing once a live application passed Verification) now covers only the core documents and "other" uploads. Catalogue documents stay changeable, because each submitted application keeps its own copy. PROPOSED.
- The per-applicant file limit rose from 10 to 15 (3 core + 6 catalogue kinds left room for only one "other" upload). Superseded files do not count. PROPOSED.
- Profile "Additional details": each item saves on its own. The declarations' "I confirm this is true" box is never pre-ticked, so the applicant confirms each time they give or change the answers. PROPOSED.

## 2026-11-29 (Per-intake requirements, Phase B step 4: apply form)
- Intakes with extra requirements are applied to on their own page, `/careers/intakes/[code]/apply`. Intakes without extras keep the one-click "Apply now". PROPOSED (no reference; built in the profile page's style).
- On the form, an optional item left empty is sent as "not answered" even if the profile has a saved value; the form always starts from the saved value, so this only happens when the applicant clears it. A required item left empty is stopped on the page and again by the server.
- Identity and education are shown read-only with a link to the profile page. PROPOSED, as agreed.

## 2026-11-29 (Per-intake requirements, Phase B step 5: recruiter view)
- The recruiter sees the submitted copy on the applicant page, under the documents. Sensitive items show "Hidden" with an inline Reveal that asks for a reason (at least 10 characters); the revealed value stays only in the page until hidden or the page is left. Same audited pattern as the super admin's IC reveal. PROPOSED.
- An activity may appear only once in sports and co-curricular activities (case-insensitive), like SPM subjects. PROPOSED.

## 2026-11-29 (Typed confirmation for applying and withdrawing)
- Applying (one-click and the apply form) and withdrawing open a confirmation that lists the intake (title, branch, track, and for applying also location and closing time) and stays locked until the applicant types the intake code. Case and surrounding spaces are ignored; pasting is allowed (blocking paste hurts accessibility). CONFIRMED by owner, who chose this over a random 6-digit number because it makes the applicant read which intake they are acting on.
- The server checks the same code: `applyToIntake(intakeId, answers, confirmCode)` and `withdrawApplication(applicationId, confirmCode)` return `not_confirmed` unless it matches the target intake. It catches a request aimed at the wrong intake; it is not a defence against scripts, which can read the code from the page.
- One-click apply had no confirmation before; it now has the same one.
- Not done (offered, owner did not choose it): a server-side limit on how often an applicant can reapply to the same intake.
- Changed the same day at the owner's request: the applicant types a random six-digit number shown in the dialog (large, grouped as "482 913", number keypad on phones, spaces ignored) instead of the 18-character intake code, which was too much for digital novices. The dialog still lists the intake's details. The page sends the intake code automatically and the server still refuses `not_confirmed` if it does not match, so a request aimed at the wrong intake is still caught. CONFIRMED by owner.
- Changed again the same day at the owner's request: only withdrawing asks for the six-digit number. Applying uses a plain confirmation that lists the intake's details, because a mistaken application can be withdrawn before the Interview stage, while a withdrawal often cannot be undone (no reapplying after close; reapplying while open joins the back of the queue). The server's intake-code check stays on both. CONFIRMED by owner.
- The withdrawal number is typed into six boxes like a PIN (`components/feedback/PinInput.tsx`): one real input covers the boxes, so screen readers hear one labelled field and pasting works; the box to fill next is outlined while focused. The shown number keeps its "482 913" grouping and the boxes have a gap after the third. CONFIRMED by owner.

## 2026-11-30 (Owner answers on open items)
- Accepting and declining an offer now ask for the typed six-digit number, like withdrawing, and list the intake and application code. `respondToOffer` takes `confirmCode` (the intake code sent by the page) and returns `not_confirmed` unless it matches. CONFIRMED by owner.
- Someone with both a degree and a diploma uploads only the highest qualification as the academic certificate (and its transcript); others may go under "Other documents". The documents page and apply form say so under those two kinds. No schema change. CONFIRMED by owner (option 1).
- Intakes keep a minimum education only; there is no maximum, so a degree holder may apply to an enlistment intake. CONFIRMED by owner.
- Each application keeps its own copy of the applicant's profile as submitted: name, IC number, date of birth, gender and citizenship (education and CGPA were already kept). Applicants may edit their profile at any time; the intake works from the copy (recruiter lists, physical benchmarks by gender, the super admin's IC reveal). A database trigger refuses any change to the copy. Existing applications were filled from the profile as it stood on 2026-11-30. CONFIRMED by owner ("applicants can change what they want, the information sent during the application is what will be used").
- Recruiters see the submitted IC number directly on the applicant page, with the other submitted details. It stays out of list views. This replaces the 2026-10 open question on recruiter IC access. CONFIRMED by owner.
- Super admins still read an IC number only through the audited reveal (CLAUDE.md least privilege); the owner asked why, answer pending.
- Each application keeps the files it was sent with: the three core documents (required to apply, server-checked, `documents_missing`) and any "other" uploads at that moment, alongside the catalogue documents the intake asked for. `ApplicationDocument` gained `kind`, and `item` is now set only for catalogue documents (CHECK constraint). Existing applications were linked to the applicant's current core and other files. CONFIRMED by owner ("proceed with your document idea").
- The verified-evidence lock is gone: applicants may replace or remove any file at any time. A file an application refers to is superseded, not deleted. Recruiters see and open only the files sent with an application of their branch; a file uploaded after applying is not visible to them. PROPOSED by Claude, accepted by owner.
- Every intake is applied to through its form (`/careers/intakes/[code]/apply`), which shows the details and documents that will be sent; one-click apply and `ApplyButton` were removed. CONFIRMED by owner.
- The audited reveal is abolished, at the owner's request, to ease staff work. Recruiters see next of kin and declarations directly in the submission, like the IC number. Super admins look an application up by code at `/admin/lookup` (a plain read; replaces `/admin/sensitive`) and see the submitted name, IC number and Medical result directly. No reason is asked and no audit entry is written for these views; opening a document file is still recorded (`document.view`). IC numbers, medical values and answers still never appear in list views or audit text. CLAUDE.md updated. CONFIRMED by owner. Note for the report: this trades the access trail for convenience.
- Moving page copy into the message catalogue (for Bahasa Malaysia) is postponed; English only for now. When resumed, put page copy in separate per-page modules so client bundles do not grow. CONFIRMED by owner.

## 2026-11-30 (Recruiter Applicants menu)
- Recruiters get an Applicants menu (`/recruiter/applicants`): everyone who applied to their branch, one row per person, newest first, with how many applications they made to the branch and their latest one that matches the filters. Withdrawn and rejected applicants are shown by default. Filters: status and track (chips), intake and year applied (dropdowns). Search by part of a name, an application code, or a whole IC number (exact match only, so the box cannot browse IC numbers by prefix). Paged on the server, 20 a page. The list shows names only; IC numbers stay off list views. CONFIRMED by owner (same style as the intakes list, no reference).
- The person's page (`/recruiter/applicants/[applicantId]`) shows their details as submitted with their latest application to the branch (IC number included) and every application to the branch, each linking to the existing per-intake applicant page, which now links back. Applications to other branches are never shown or counted. Names come from each application's own copy.
- The super admin Settings page is removed at the owner's request. The cap on active applications is a fixed config value again (`MAX_ACTIVE_APPLICATIONS = 2`, PROPOSED), replacing the 2026-10-25 decision that made it a super admin setting. The `SystemSetting` table was dropped (migration `20261130120000_drop_system_setting`); older audit entries `setting.application_cap` stay in the log. CONFIRMED by owner.

## 2026-11-30 (Staff navbar)
- On recruiter and super admin pages the navbar shows only the role's own sections (recruiter: Intakes, Applicants, Analytics; super admin: Metrics, Recruiters, Applicants, Audit log), with the current one underlined. The logo goes to the role's start page; the account menu names the account (and branch) and offers "View Public Site" and Logout. The public footer is not shown on these pages. On public pages staff keep the public navbar, footer and the role button back to their work. Applicants are unchanged. CONFIRMED by owner (same style, no reference).
- Staff pages moved into the `app/(staff)` route group (same URLs) with their own layout; `SiteHeader`/`SiteNavbar` take `variant="staff"`. While the session loads, staff pages show only the logo and theme toggle. The admin pages' in-page section tabs were removed, since the navbar now carries them.
- The super admin audit log table no longer shows the Remark column (owner's request). Remarks are still stored with each entry; only the view drops them.

## 2026-11-30 (Super admin Applicants)
- The super admin's Look up page is replaced by an Applicants menu (`/admin/applicants`): the recruiters' Applicants list across every branch, with a Branch filter, the same status, track, intake and year filters, and the same search (part of a name, an application code, or a whole IC number). Each row names the branch; the count covers every branch. The person's page (`/admin/applicants/[applicantId]`) shows the details as submitted with their latest application (IC number included) and every application in every branch with its Medical result (outcome, height, weight, fitness, doctor's note). No per-intake pages open from it. This widens the super admin's access to personal data across all branches; nothing is logged for viewing. CONFIRMED by owner.
- Recruiters and the super admin share one implementation (`lib/queries/branch-applicants.ts` with a branch scope; components in `components/applicants/`). A recruiter is always held to their own branch, whatever the URL says.
- The audit log has one search box instead of "Action starts with" and "Entity type": part of the actor's email, the action or the entity type (any case), or the start of the entity id. Role and the From/To dates stay as separate filters. The URL parameter is `q`; the old `action` and `entityType` parameters are no longer read. Application codes are not in the log (it stores ids), so they find nothing; the Applicants page is the place for those. A substring search reads the whole table; fine at project scale, a real deployment would add a trigram index. CONFIRMED by owner.
- The super admin's "Temporary password" field for a new recruiter has the same show/hide eye button as login and signup. `PasswordField` now follows the field's tone (glass on the auth cards, the site's own colours elsewhere), and Edge's built-in reveal is hidden on any field that has ours (`data-reveal`).

## 2026-11-30 (Recruiter accounts)
- A forgotten recruiter password is solved by the super admin setting a new temporary password on the recruiter's page (`resetRecruiterPassword`, audited as `recruiter.reset_password` with the field name only). Passwords are stored only as bcrypt hashes and are never shown or recovered. This is not the out-of-scope self-service password reset (no email involved). Existing signed-in sessions are not ended by it (JWT); deactivating does that. Supersedes the 2026-10 note that a forgotten recruiter password cannot be recovered. CONFIRMED by owner.
- Not done, owner's choice: forcing a recruiter to choose their own password after a temporary one, and a "Change password" option for recruiters. A self-service "Forgot password" for users may be considered later.
- Each recruiter has a page (`/admin/recruiters/[userId]`, opened from the list): account (email, branch, status, created, password last set), work (intakes created, stage results entered), manage (move branch, activate or deactivate, new temporary password) and their latest ten audit entries with a link to the audit log filtered to their email. Moving and deactivating left the list rows, which now show branch, status and created date. CONFIRMED by owner (same style).
- Recruiters have a full name and a service number (mock data only). Both are required for recruiter accounts and absent for applicants and the super admin (CHECK constraint). The service number is unique, stored in capitals, and limited to letters, digits and dashes, 3 to 24 characters: a PROPOSED format, since the real ATM one is unknown. Demo recruiters use clearly fake `DEMO-...` numbers; existing recruiters in older databases were given `DEMO-` placeholders by the migration. The super admin enters both when creating a recruiter and can correct them on the recruiter's page (`updateRecruiterDetails`, audited as `recruiter.update` with field names only). The name is shown in the recruiter list (search covers name, email and service number), on the recruiter's page, in the staff account menu, and next to the email in the audit log (whose search also covers names). CONFIRMED by owner.
- The applicant's login email is shown on the applicant's page for recruiters (their branch) and the super admin (all), in the Details section, so staff have a way to contact them; it stays out of list views. The applicants search also finds part of an email once the text contains an @ (for example `@gmail`). The email is the account's current one, not a copy taken at apply time; applicants cannot change it in the app. CONFIRMED by owner.
- The super admin does not edit applicant details: the submitted copy is the record and decides eligibility, benchmarks and scoring, and applicants own their profile (they correct it themselves, or withdraw and reapply while the intake is open). No account-level applicant actions either. CONFIRMED by owner.
- The super admin has an Intakes menu (`/admin/intakes`): every branch's intakes, read-only, with Branch, Status, Stage and Track filters and a title or code search (recruiters' intake search now also matches codes). The intake page (`/admin/intakes/[intakeId]`) shows the overview with the creating recruiter (linked to their page), application counts by status and offer state, each stage's state, schedule and counts, the criteria and weights, and the extra requirements, with "View applicants" opening the Applicants page filtered to the intake. No create, edit, publish, result, finalize or selection actions: those stay with the branch's recruiters. CONFIRMED by owner.
- The Applicants page's Intake filter lists every intake in scope, not only those with applications, so a filter set by a link always shows in the dropdown.
- Fixed: today's new staff pages loaded their data before the page frame checked the role, so an applicant or a deactivated recruiter got an error instead of "not for you" or the login page. Each now checks the role first.

## 2026-11-30 (Public pages brought in line with the system)
- Privacy policy (updated 30 Nov 2026): administrators now see every application directly (IC number, details, answers, medical results) and their viewing is not logged; recruiters see what was sent with applications to their service (details with IC and email, answers including next of kin and declarations, files); additional details and intake-specific documents are listed; each application keeps a copy of what was sent; documents can be replaced at any time; opening a file is logged. The old "audited reveal" and "documents lock after verification" wording is gone.
- Guide and FAQ: the portal's own rules are stated instead of "To be confirmed": an account is needed; the three core documents (PDF, JPEG or PNG, up to 5 MB) come before applying; a sent application cannot be changed (withdraw before Interview, reapply while open); up to two active applications (PROPOSED); accepting an offer withdraws the others; offers are answered by the end of the deadline day, Malaysia time; waitlist places go in ranking order. Every "check your email and phone" line now says updates appear in the portal's notifications (no email or SMS). Outcomes include "not selected". The contact checklist asks for the application code.
- Eligibility: the documents list matches the portal (highest qualification, one photo, intake-specific extras); the background and security check is marked "To be confirmed by ATM" and noted as outside the five stages; the specialist track notes the PROPOSED degree-with-minimum-CGPA rule.
- Left as "To be confirmed by ATM" (ATM policy, not the portal's): age limits, fees, selection duration, missing a stage, postings, retests, reporting, data retention.

## 2026-12-02 (Photo backgrounds and heading reveal)
- Page-hero backgrounds in `public/bands/`, shown by `components/site/SectionBackdrop.tsx` (a photo under a theme-token scrim, heavier on the left, so light text keeps AA contrast). All are public domain works of the U.S. military from Wikimedia Commons, the same rule as `public/hero`, resized to 1600 px wide:
  - `eligibility.jpg` (Eligibility hero): same series, (9050550).jpg (Royal Malaysian Air Force recruits, push-ups).
  - `careers.jpg` (Careers hero): "Survival in the Tropics- Malaysian Army Shares Essential Jungle Training with U S and Australian Soldiers (9191510).jpg".
  - `guide.jpg` (Guide hero): same series, (9191505).jpg.
  - `life.jpg` (Life in ATM hero): same Survival series, (9191514).jpg.
  - Branches hero is three panels side by side (`TriptychBackdrop`, only the first on a phone): `branches-army.jpg` = same Survival series (9191507).jpg; `branches-navy.jpg` = "US Navy 100609-N-0995C-019 U.S. and Royal Malaysian Navy Sailors train on a bridge team simulator during Cooperation Afloat Readiness and Training (CARAT) Malaysia 2010.jpg"; `branches-air-force.jpg` = "RMAF-USAF Cope Taufan 2012 (120411-F-LX290-007).jpg" (a Royal Malaysian Air Force crewman). All public domain.
- "How it works" was tried with a photo and went back to plain: next to "Find your fit" (also a navy photo band) on the landing page the two read as one block. Keep one photo band per stretch of the page. Other page heroes and "Service life" are left plain for now.
- The public headings use the airforce.com-style block reveal (`components/site/RevealHeading.tsx`): once per heading per browser session (sessionStorage), and it plays even with reduced motion on (owner's choice, as with the navbar slide). With scripting off the text stays visible. CONFIRMED by owner.

## 2026-12-02 (Selection ranks on the 2-decimal score)
- Final selection ranks on total points and aptitude points rounded to 2 decimals, the same
  number the recruiter sees in the preview. Two candidates showing the same score are tied and
  fall through to aptitude points, then application order. Owner's decision.
- The tie-break order itself (total, aptitude, application order) is still a PROPOSED assumption.

## 2026-12-03 (Batch waitlist promotion)
- The Selection tab can promote several waitlisted applicants in one confirmation: a chosen number, or "fill all free places". The one-person button stays.
- Rules are unchanged: strictly ranking order, one transaction under the same intake lock (a batch is all or nothing), each promoted applicant gets a fresh offer window from the promotion day, a notification, and their own audit entry.
- An explicit number above the free places (or above what the waitlist holds) is refused, not shortened. Only "fill" clamps to what fits.
- Owner approved on 2026-12-03. Whether real practice promotes in batches is still unconfirmed by ATM.

## 2026-12-03 (Cancel intake)
- A recruiter can cancel a PUBLISHED intake of their own branch, for an intake created in error. New intake status CANCELLED, with `cancelledAt` and a plain-text `cancelReason` (10 to 500 characters, shown to the applicants).
- Allowed only before final selection has run (Interview stage not finalized), so nobody is withdrawn from a place they were offered. After that the intake is wound down with Complete. A draft with no applications is deleted, not cancelled.
- Irreversible in v1 (no corrections, no reopening). Cancelled intakes are kept for the record and fully frozen (no edits).
- Every live application (in progress, waitlisted, selected) becomes WITHDRAWN with `withdrawnByCancel = true`, so applicants see "cancelled by the recruiting team" and the reason instead of "you withdrew". Withdrawn applications do not count toward the cap of 2, so the applicants can apply elsewhere at once.
- Each affected applicant gets an in-app notification. The audit log gets one entry for the intake and one per application, naming fields only; the free-text reason is kept out of it.
- Stronger confirmation: the dialog asks for the reason and a fresh six-digit number typed back (the same pattern as withdrawing and answering an offer), and the server also requires the intake's own code. The cancel locks the intake and its stage rows, so it cannot race with a stage finalize.
- Owner approved on 2026-12-03.

## 2026-12-03 (Waitlist removed)
- Owner's decision: the waitlist and waitlist promotion are removed completely. Final selection now gives SELECTED to the top N (the quota) and REJECTED (reason "Outside quota") to every other passer. Supersedes "Batch waitlist promotion" above and the W = N default.
- A declined or lapsed offer leaves its place unfilled; nobody is moved up. Known limitation for the report. The Selection tab still shows quota, held and unfilled places, and the selected list with each offer's state.
- Database: `WAITLISTED` dropped from `ApplicationStatus` (type rebuilt) and `Application.promotedAt` dropped, migration `20261203120000_remove_waitlist`. Rows still waitlisted at migration time became REJECTED at INTERVIEW with no rank; old waitlist and promotion notifications were replaced by the "not selected" or "selected" notice that now holds. Past `selection.promote` audit entries stay (append-only).
- The active-application cap counts IN_PROGRESS and SELECTED with a pending or accepted offer.
- COMPLETED no longer stops anything; it marks the drive as finished.
- Public guide page renamed from `/guide/offers-and-waitlist` to `/guide/offers` (no redirect from the old address); FAQ "What does a waitlist place mean?" replaced by "What if I do not answer my offer in time?".
- Whether the real ATM process keeps a waitlist remains a known unknown.

## 2026-12-03 (Staff intake list: dates and order)
- Each row shows the open and close date-times on their own line under the title. The labels change tense with the date ("Opens / Closes" ahead, "Opened / Closed" past), which replaces the "Closed" chip. The "Open" and "Opens later" chips stay. Applies to the recruiter and super admin lists (shared component).
- Order stays newest created first (owner's choice 2026-12-03, after trying an order grouped by what needs attention: simpler to explain, and the status and stage filters cover the rest).

## 2026-12-03 (No status filter on the branch-wide Applicants list)
- The recruiter's Applicants page and the super admin's `/admin/applicants` lose the Status filter. The list is one row per person, and a person can hold applications in several states, so filtering people by one application's status was confusing (the row's badge changed with the filter). Status stays filterable on each intake's own Applicants page.
- Rows are unchanged: each shows the person's latest application within the other filters (track, intake, year, search), newest application first. A `status` left in an old URL is ignored. Owner approved 2026-12-03.

## 2026-12-03 (Database time zone fix)
- Bug found while building the analytics year filter: the Prisma pg adapter sends times without a time zone, so on a PostgreSQL server set to Malaysia time the intake open and close times (the only timestamptz columns) were stored 8 hours early. The app read them back with the same shift, so pages looked right, but intakes converted by the 2026-10-30 migration showed 08:00 / 07:59, and raw SQL that reads those columns gave wrong years.
- Fix: every Prisma client (app and seed) is built with `createDbAdapter` in `lib/db-adapter.ts`, which runs the database session in UTC. The pages still show Malaysia time (lib/clock). An integration test checks the raw stored instant.
- Also fixed: the daily applications charts (recruiter, intake and super admin analytics) counted each application on its UTC day; they now use its Malaysia day.
- The dev database was reset and re-seeded (owner approved 2026-12-03), since the wrong and the correct stored times could not be told apart. The bulk demo was reloaded at the Interview stage (selection not confirmed).

## 2026-12-03 (Year filter on the recruiter analytics)
- `/recruiter/analytics` is shown for one year at a time, defaulting to the current year (Malaysia time), with "All years" as an option: the same rule as the super admin's metrics. An intake belongs to the year it opens in, and all its applications, results and offers follow it, so an intake is never split across years. The tiles, both charts and the intake table follow the year; each intake's own Analytics tab is not filtered.
- A year dropdown rather than a date range: the numbers describe recruitment drives, and a date range on application dates would split an intake's numbers. Owner approved 2026-12-03. No track filter (kept simple).

## 2026-12-03 (Not ranked is not a failed stage)
- At final selection, an applicant who failed the interview (or whose results were incomplete) is REJECTED with rejectedAtStage = INTERVIEW. An applicant who passed every stage but ranked outside the quota is REJECTED with no rejection stage.
- Why: everyone used to be recorded at INTERVIEW, so applicants who passed the interview were told "You did not pass the Interview stage", and the "Final selection" bar of the rejection charts (recruiter, intake and super admin analytics) was always 0. Now they read "Not selected for this intake." and count under Final selection.
- Existing rows: migration `20261203150000_not_ranked_no_stage` clears the stage for rejected applications whose interview result is PASSED. Owner approved 2026-12-03.

## 2026-12-03 (Staff land in their own area after login)
- After logging in, a recruiter goes straight to `/recruiter/intakes` and a super admin to `/admin/metrics` (the first item of each role's menu). Applicants still land on the home page. The choice lives in `homePathFor` (`lib/auth/home.ts`), an exhaustive switch on the role. Owner asked for it on 2026-12-03.

## 2026-12-03 (Super admins open applicants' documents)
- Super admins may open any file sent with an application, in every branch. CONFIRMED by owner 2026-12-03 (answers the open question "should super admins be able to open document files?").
- Same rule as recruiters: only files sent with an application, so a file uploaded after applying, and never sent, stays the applicant's own. Each view writes a `document.view` audit entry with role super_admin (the id only, never the file name). PROPOSED detail.
- The super admin's applicant page lists the files sent under each application, with a View link that opens in a new tab.

## 2026-12-03 (No "to be confirmed" labels on the public pages)
- Owner's decision: Eligibility, Life in ATM and Guide pages no longer show "To be confirmed by ATM" tags, "Draft wording" notices, the contact page's placeholder notice or the story pages' "Sample story" notice, so the portal reads as finished.
- Where a label stood in for missing content, the text now states only how this portal works, or stays general: FAQ answers (age range per intake, no fee to apply, stage dates shown on the Applications page, missing a stage, postings), the standards-by-track table (height, BMI and fitness events set per intake), opening hours ("Monday to Friday, during office hours"), reply time ("usually within a few working days") and reapplying to a later intake. These are PROPOSED wording, not confirmed ATM rules.
- The pay table lists ranks only until salaries are filled in (`payRanks.ts`); its column appears once any rank has a salary. Rank names still need checking against ATM's real structure.
- The people, stories, photos and contact details are still invented placeholders; the project report must say so, since the pages no longer do. The privacy and accessibility pages keep their tags (not part of this change).

## 2026-12-22 (Malaysian photos on the Navy and Air Force pages)
- At the owner's request the photos of foreign personnel on `/branches/navy` and `/branches/air-force` were replaced with Malaysian ones from Wikimedia Commons, all public domain or CC0, some cropped. The heroes and the Su-30MKM photo were already Malaysian and stay. New file names avoid stale image caches. Files in `public/branches/`:
  - `navy/kd-lekir.jpg`: "Malaysian corvette KD Lekir (F-26) arrives at Pearl Harbor, Hawaii (USA), 27 June 2022 (220627-N-EE352-1039).JPG" (public domain).
  - `navy/bridge-officer.jpg`: "US Navy 100609-N-0995C-002 Royal Malaysian Navy Sub Lt. Syamsul Hari points out equipment on a bridge simulator to Sailors assigned to the guided-missile frigate USS Vandegrift (FFG 48).jpg" (public domain); also on Life in ATM.
  - `navy/thermal-imager.jpg`: "US Navy 100401-N-8335D-674 Damage Controlman 2nd Class Titan Brockopp shows Royal Malaysian navy sailors a Navy infrared thermal imager.jpg" (public domain).
  - `navy/warfare-officer.jpg`: "MRF-SEA Marines, Royal Malaysian Armed Forces Continue Rapid Response Planning Process during CARAT Malaysia 2025 (9428573).jpg" (public domain).
  - `navy/diver.jpg`: "US Navy 110609-N-VP123-086 A Royal Malaysian Navy diver enters the water for a tandem familiarization dive with a U.S. Navy Diver during Cooperatio.jpg" (public domain).
  - `navy/super-lynx.jpg`: "A Royal Malaysian Navy Super Lynx helicopter prepares to land on the flight deck of the littoral combat ship USS Freedom (LCS 1) in the South China Sea during landing qualifications June 18, 2013, as part 130618-N-PD773-083.jpg" (public domain).
  - `navy/medics.jpg`: "Sailors conduct emergency medical training. (9095462196).jpg" (public domain); the medics are from the Royal Medical Corps of the Malaysian Armed Forces, not the navy itself.
  - `navy/instructor.jpg`: "CARAT Malaysia Explosive Ordnance Disposal Practical Demo (8730268).jpg" (public domain).
  - `air-force/mig-29-formation.jpg`: "Royal Malaysian Air Force MiG-29's show off during the 2012 Singapore Airshow 120215-F-MQ656-003.jpg" (public domain).
  - `air-force/hornet.jpg`: "F 18 Hornet on display during open day.jpg" (CC0); aircraft on display; no openly licensed photo of Malaysian technicians was found.
  - `air-force/butterworth.jpg`: "Cope Taufan 140618-F-XT249-549.jpg" (public domain); stand-in: no openly licensed photo of Malaysian controllers was found; the formation includes U.S. aircraft.
  - `air-force/paskau.jpg`: "65th Merdeka Day 2022 Picture 51.jpg" (CC0).
  - `air-force/loadmaster.jpg`: "A Royal Malaysian Air Force (RMAF) loadmaster guides the loading of a cargo delivery system bundle onto a RMAF CN-235 transport aircraft at Pochentong Air Base, Cambodia, before the first flights of Pacific 130603-F-ZZ999-002.jpg" (public domain).
  - `air-force/winch-rescue.jpg`: "Royal Malaysian Air Force Cpl. Shahzaihar Zainol, a combat air rescueman, recovers Capt. Daniel Parrish, 67th Fighter Squadron F-15C pilot, as part of Exercise Cope Taufan 2012 at TUDM Butterworth.jpg" (public domain).
  - `air-force/map-planning.jpg`: "RMAF-USAF Cope Taufan 2012 (120411-F-LX290-008).jpg" (public domain).

## 2026-12-22 (Applicants land on their applications; new accounts on their profile)
- After logging in, an applicant goes to `/applications` (My applications), where progress, schedule and offers are. Straight after signup, a new account goes to `/profile` instead, because nobody can apply until the profile is filled in (`logInAfterSignup` in `app/actions/auth.ts`). Replaces "Applicants still land on the home page" from 2026-12-03. Owner asked for it on 2026-12-22.
