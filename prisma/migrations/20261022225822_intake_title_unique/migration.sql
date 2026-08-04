-- A branch cannot reuse an intake title (case-insensitive).
CREATE UNIQUE INDEX "intake_branch_title_unique" ON "Intake" ("branch", lower("title"));
