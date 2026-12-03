-- The waitlist was removed (owner's decision 2026-12-03). Final selection now ends with SELECTED or REJECTED.

-- Existing waitlist notices no longer describe anything: replace them with the outcome that now holds.
-- Applicants still waitlisted become rejected at the Interview stage; promoted ones are simply selected.
DELETE FROM "Notification" WHERE "kind" IN ('selection.waitlisted', 'selection.promoted');
INSERT INTO "Notification" ("id", "userId", "kind", "createdAt")
SELECT 'mig_waitlist_' || a."id",
       p."userId",
       CASE WHEN a."status" = 'WAITLISTED' THEN 'selection.rejected' ELSE 'selection.selected' END,
       CURRENT_TIMESTAMP
FROM "Application" a
JOIN "ApplicantProfile" p ON p."id" = a."applicantId"
WHERE a."status" = 'WAITLISTED' OR a."promotedAt" IS NOT NULL;

UPDATE "Application"
SET "status" = 'REJECTED', "rejectedAtStage" = 'INTERVIEW', "rank" = NULL
WHERE "status" = 'WAITLISTED';

-- Postgres cannot drop an enum value, so the type is rebuilt. The partial unique index depends on it.
DROP INDEX "Application_one_live_per_intake";
ALTER TYPE "ApplicationStatus" RENAME TO "ApplicationStatus_old";
CREATE TYPE "ApplicationStatus" AS ENUM ('IN_PROGRESS', 'SELECTED', 'REJECTED', 'WITHDRAWN');
ALTER TABLE "Application" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Application"
  ALTER COLUMN "status" TYPE "ApplicationStatus" USING ("status"::text::"ApplicationStatus");
ALTER TABLE "Application" ALTER COLUMN "status" SET DEFAULT 'IN_PROGRESS';
DROP TYPE "ApplicationStatus_old";
CREATE UNIQUE INDEX "Application_one_live_per_intake" ON "Application"("applicantId", "intakeId") WHERE status <> 'WITHDRAWN';

ALTER TABLE "Application" DROP COLUMN "promotedAt";
