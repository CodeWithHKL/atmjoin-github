# Recording talk script (spoken words, 10 minutes)

Read together with `docs/demo-script.md` (click steps, accounts, sets). Text in *[brackets]* is an action. Record one segment at a time. Short sentences, a pause at every page change, about 125 words a minute.

## 0:00 Recap and headline (30 s)
*[Landing page.]*
"Hello, this is my progress update for the unified recruitment portal. As a reminder, it is one portal for the Army, Navy and Air Force. An applicant applies to an intake and moves through five fixed stages. Recruiters enter the offline results and finalize each stage, and the final selection is computed and ranked.

Since the last meeting I have built the screens for all three roles and done a full UI overhaul. In this video I will go through every page briefly, then give the completion status."

## 0:30 Public pages and login (1 min 30 s)
*[Landing, scroll.]* "This is the landing page with the new design."
*[Branches, open one.]* "Each branch has its own page."
*[Careers, Tracks, Intakes.]* "Three tracks: officer, enlistment and specialist. The intakes page filters by branch, track and status, with server-side pagination."
*[Open the Navy intake.]* "An intake page shows requirements, physical benchmarks and the five-stage schedule, which reads 'to be announced' until the recruiter sets it."
*[Click the location link.]* "The location opens a map."
*[Eligibility pages.]* "Eligibility explains the general rules, each track, and the medical and physical standards."
*[Guide pages.]* "The guide covers how to apply, the five stages, offers and the waitlist, the FAQ and contact."
*[Life in ATM pages.]* "And there is a life-in-ATM section with benefits and stories."
*[Switch the theme.]* "Light, dark and system themes. It remembers your choice and does not flash on load."
*[Login, eye icon.]* "The login uses a glass design, with a show and hide button."
*[Signup, type a password.]* "Signup has a password strength meter."
*[Phone width.]* "And it works on a phone, because it is mobile-first."

## 2:00 Applicant pages (1 min 30 s)
*[Log in, apply.]* "I'm now an applicant. When I apply, the server rechecks everything: eligibility, that the intake is open, no duplicate and the limit of two active applications."
*[My applications.]* "My applications shows a five-stage tracker for each one, with the status written out as well as coloured. The applicant sees passed or failed, the stage, the schedule and the offer, never scores or medical values."
*[Profile.]* "The profile holds the applicant's own details. Date of birth and gender are entered here and used for eligibility."
*[Documents.]* "Documents lets the applicant upload the required files. They are checked later, at the verification stage."
*[Notifications.]* "And notifications tell them when a stage is finalized or an offer is made."

## 3:30 Recruiter pages and core flow (3 min 15 s)
*[Intakes list.]* "Now the recruiter. A recruiter works on one branch only. The list has filters, a stage filter, search and pagination."
*[New intake form.]* "Creating an intake sets the criteria as data: age, education, pass scores, weights, and the physical benchmarks for each gender. It warns if the intake overlaps another."
*[Locked badges.]* "Once applications exist, fields such as the track and criteria are locked, and the page says why."
*[Applicants tab.]* "The applicants tab shows names only, and each applicant's documents."
*[Stages, Finalize.]* "On the stages tab, if I try to finalize Verification now, the system refuses and lists the reasons: some results are pending and one is flagged."
*[Worklist.]* "Results are typed in by hand because assessments happen offline. A flagged result must be resolved with a remark."
*[Finalize.]* "Now I can finalize. It runs as one transaction: passers move on, failures are rejected and recorded, the results lock, and an audit entry is written. It is safe against a double click."
*[Nov 2026, Selection.]* "This intake has already passed four stages. Before the last stage, the system shows a preview of who is selected, waitlisted and rejected."
*[Note.]* "The ranking and point formulas are my proposals, not confirmed ATM rules, and the page says so."
*[Confirm.]* "This cannot be undone, so the system recomputes at confirmation and refuses if anything changed."
*[Places, waitlist, Promote next.]* "If someone declines, the recruiter promotes the next person on the waitlist, and two recruiters cannot take the same place."
*[Announcements.]* "Recruiters can send announcements to the applicants still in the running."
*[Analytics.]* "And there are analytics for each intake and across the branch."

## 6:45 Applicant accepts (30 s)
*[Applicant window, Accept offer.]*
"Back as the applicant, I have an offer. I accept it, and the system withdraws my other application automatically, which frees that place."

## 7:15 Super admin pages (1 min 30 s)
*[Metrics.]* "The super admin sees cross-branch metrics, filtered by branch, track and year."
*[Recruiters.]* "They manage recruiter accounts: create one, move a recruiter to another branch, or deactivate. These take effect immediately."
*[Audit log.]* "The audit log is append-only. It names the fields that changed, never the values."
*[Settings.]* "Settings holds the application limit."
*[Sensitive data.]* "Sensitive data, such as an ID number, can only be seen through an audited reveal with a written reason. This is fake data."

## 8:45 Completion status (1 min)
"Now the progress. Measured against the functions report, the system is at about seventy-five percent. That figure includes functions I have deliberately scoped out, such as OTP or multi-factor login, email delivery and password reset. If I trim those from the scope, the system is about ninety percent done, meaning the core functions work from end to end.

What remains is the find-your-fit page, an offer-deadline reminder, Bahasa Malaysia text, and corrections after a stage is finalized, which is a known limitation. Several rules, including the scoring formulas, are marked as proposed assumptions that I still need to confirm.

The rules are covered by around 160 unit tests and 120 integration tests, plus browser tests of the main flows."

## 9:45 Close (15 s)
"That is the update. I would welcome your feedback on the interface, and on which of the remaining items to do first. Thank you."

## Cut list if the recording runs long
Drop, in this order: the phone-width view, the Life in ATM pages, the Settings page, the analytics page, the Guide sub-pages.
