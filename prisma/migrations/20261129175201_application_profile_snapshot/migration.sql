-- Each application keeps the profile as it was submitted, so the applicant may edit their profile
-- afterwards without changing what the intake works from (name, IC number, date of birth, gender,
-- citizenship; education and CGPA were already kept).

ALTER TABLE "Application"
  ADD COLUMN "fullNameAtApply" TEXT,
  ADD COLUMN "icNumberAtApply" TEXT,
  ADD COLUMN "dateOfBirthAtApply" DATE,
  ADD COLUMN "genderAtApply" "Gender",
  ADD COLUMN "citizenMalaysianAtApply" BOOLEAN;

-- Existing applications take the profile as it is now: the closest record there is of what they sent.
UPDATE "Application" AS a
SET "fullNameAtApply" = p."fullName",
    "icNumberAtApply" = p."icNumber",
    "dateOfBirthAtApply" = p."dateOfBirth",
    "genderAtApply" = p."gender",
    "citizenMalaysianAtApply" = p."citizenMalaysian"
FROM "ApplicantProfile" AS p
WHERE p.id = a."applicantId";

ALTER TABLE "Application"
  ALTER COLUMN "fullNameAtApply" SET NOT NULL,
  ALTER COLUMN "icNumberAtApply" SET NOT NULL,
  ALTER COLUMN "dateOfBirthAtApply" SET NOT NULL,
  ALTER COLUMN "genderAtApply" SET NOT NULL,
  ALTER COLUMN "citizenMalaysianAtApply" SET NOT NULL;

-- The snapshot is the record of what was submitted: it is never changed after insert.
CREATE OR REPLACE FUNCTION application_snapshot_block_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'The profile snapshot of an application cannot be changed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER application_snapshot_no_update
BEFORE UPDATE ON "Application"
FOR EACH ROW
WHEN (
  OLD."educationAtApply" IS DISTINCT FROM NEW."educationAtApply"
  OR OLD."cgpaAtApply" IS DISTINCT FROM NEW."cgpaAtApply"
  OR OLD."fullNameAtApply" IS DISTINCT FROM NEW."fullNameAtApply"
  OR OLD."icNumberAtApply" IS DISTINCT FROM NEW."icNumberAtApply"
  OR OLD."dateOfBirthAtApply" IS DISTINCT FROM NEW."dateOfBirthAtApply"
  OR OLD."genderAtApply" IS DISTINCT FROM NEW."genderAtApply"
  OR OLD."citizenMalaysianAtApply" IS DISTINCT FROM NEW."citizenMalaysianAtApply"
)
EXECUTE FUNCTION application_snapshot_block_update();
