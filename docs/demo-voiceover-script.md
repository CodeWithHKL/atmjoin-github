# Voiceover script, 8-minute version (follows the recorded video)

Text in *[brackets]* is what is on screen, not something to say. About 800 spoken words, which is about 6.5 minutes of speech at 125 words a minute. The rest of the 8 minutes is pauses at page changes and silent moments while something loads or you click. The video is longer than the narration, so the "Edit guide" at the end says which parts to speed up or cut to land on 8:00. If you finish early, leave the silence; if you run long, drop the lines marked *(optional)*. Reword anything that doesn't sound like you.

## Opening (about 35 s)
*[Landing page.]*
"Assalamualaikum, I'm Haikal. This is my progress update for ATM Join, the unified recruitment portal for the Malaysian Armed Forces. It brings the Army, the Navy and the Air Force into one website with one data model.

Since the last meeting, I've built the screens for all three roles, applicant, recruiter and super admin, and I've done a full UI overhaul. Overall progress is a bit over seventy-five percent, which I'll explain at the end."

## Public pages (about 1 min)
*[Landing page, scroll to the footer. Branches, Army, Careers, Tracks, Intakes.]*
"First, the public side. This is the new landing page, with a hero section that changes images, and each image has its own call to action. Here are the Branches pages, and Careers with the three tracks: officer, enlistment and specialist. They all follow the same five stages. The Intakes page lists the recruitment drives."

*[Eligibility, Life in ATM, Guide, theme toggle.]*
"There's also Eligibility, with a page for the general rules, the medical and physical standards, and each track, then Life in ATM, and a Guide that explains the process. The theme can be light or dark."

*[Navy Enlistment Drive 2027, Sign Up, password strength.]*
"This is one intake page. It shows the requirements, the physical benchmarks and the stage schedule, which says 'to be announced' until the recruiter sets it. On signup, the password has a strength meter. I won't finish this signup."

## Applicant (about 1 min 15 s)
*[New window, applicant login.]*
"Now the applicant. This is an existing candidate, so you can see data that's already in the system."

*[Navy Enlistment Drive 2027, Apply. My applications.]*
"I'll apply to the Navy drive. The server rechecks everything itself: eligibility, that the intake is open, no duplicates, and the limit of two active applications. In My Applications, there are now two: this Navy drive and an Army drive from November 2026. Each has a five-stage tracker."

*[Documents, view each. Notifications, mark as read. Profile.]*
"Documents holds the IC copy, the photo and the academic certificate. These are demo images, and they're checked later at the Verification stage. Notifications tell the applicant when a stage is finalized or an offer is made, and the profile holds their own details, including date of birth and gender."

## Recruiter (about 3 min)
*[New window, Army recruiter login. Intakes, status filter, search.]*
"Now the recruiter, the main part. A recruiter works on one branch only. The intake list has filters and search, so if I search 'army enlistment drive', it lists the matching ones."

*[New intake, scroll.]*
"A new intake sets the criteria as data: dates, age, education, pass scores, weights and the physical benchmarks."

*[Dec 2026 overview, hover the locked fields.]*
"In the December 2026 drive, applicants already exist, so the track, the criteria and the open time are locked. Hovering shows the reason."

*[Applicants, Mohd Firdaus, view documents.]*
"The applicants list shows names only. Opening an applicant lets the recruiter view the documents, and every view is written to the audit log."

*[Analytics.]*
"There's also analytics for each intake." *(optional)*

*[Stages, Verification worklist, failed, flagged with a remark.]*
"On the Stages tab, assessments happen offline, so the recruiter enters each result by hand. I'll mark a few pending applicants as failed. This one is flagged, which means it needs a recruiter's review, so I'll resolve it with a remark. A flag blocks the stage until it's decided."

*[Finalize Verification.]*
"Now I finalize Verification for the whole intake. In one transaction, the passers move on, the failed applicants are rejected and recorded, the results lock, and an audit entry is written. In version one there are no corrections after this, so I'm careful."

*[Aptitude worklist.]*
"Aptitude is now the current stage." *(optional)*

*[Nov 2026, Interview worklist, Applicants, Selection, confirm.]*
"For the final selection, I'll use the November 2026 drive, which has already passed four stages. The selection page shows a preview first: three selected, two waitlisted and one rejected, ranked by points. The ranking and the formulas are my own proposals, not confirmed ATM rules. This can't be undone, so the system recomputes it when I confirm and blocks it if anything changed. I'll confirm now."

## Accept the offer (about 25 s)
*[Applicant window, My applications, Accept offer.]*
"Back as the applicant, the November drive now says I'm selected. I'll accept. The Navy application is withdrawn automatically, because accepting one offer withdraws the others."

## Super admin (about 45 s)
*[Super admin login, Metrics, view as table.]*
"Finally the super admin. Metrics compares the branches, with a view-as-table option on the charts."

*[Recruiters, Audit log, Settings, Sensitive data.]*
"Here they manage recruiter accounts, and the audit log is append-only, showing which fields changed and never the values. Settings holds the application limit, and sensitive data can only be seen through an audited reveal with a written reason."

## Progress report (about 55 s)
*[Excel sheet, completed functions, then the not-done rows.]*
"Now the progress report. The completed functions cover the whole flow for all three roles. What's not done falls into four groups: account functions, which are password reset and email OTP; content management, such as branch information, the FAQ, guides and the career quiz; wider admin functions, such as browsing all applicants, overriding statuses and system reports; and email notifications.

Counting all of these, the system is at about seventy-five percent. Some of them are outside the scope we discussed, such as email, OTP and password reset, so we may trim them. If we do, it's already over ninety percent, meaning the core works end to end. For now, I'm reporting seventy-five."

## Closing (about 10 s)
"That's my update. I'd welcome your feedback and your priorities for the remaining work. Thank you, and wassalam."

## Edit guide (not to read aloud)
The narration is about 8 minutes. Make the video match it:

| Video part | Speed or cut |
|---|---|
| Public pages (landing to footer, Branches, Army, Careers, Tracks, Intakes, Eligibility, Life in ATM, Guide) | Speed up 3x to 4x, keep about 40 s on screen, leave the intake page and signup at normal speed. |
| Applicant: Documents, Notifications, Profile | Speed up the scrolling, keep each page about 8 s. |
| Recruiter: New intake, Analytics, Aptitude worklist | Speed up 2x to 3x, or cut Analytics and Aptitude. |
| Recruiter: Verification worklist, finalize, Selection | Keep at normal speed. This is the core. |
| Super admin | Keep each page to about 6 s. |
| Excel sheet | Show the summary and the not-done rows, not the full scroll. |

## Notes (not to read aloud)
- **Trimming:** "Override application status" and "Browse all applicants" conflict with the project brief (the super admin does not change recruitment results, and has no applicant data without an audited reveal). Email delivery, OTP and password reset are out of scope in the brief. Content management and the quiz are not listed either way. Confirm any trim list with your supervisor before presenting it as agreed.
- **If the narration runs long:** drop the lines marked *(optional)* first, then the Life in ATM and Guide mention.
- **Check against the video:** I didn't see the screens, so the count of applicants you marked as failed and the order of the Eligibility pages are written in general terms.
