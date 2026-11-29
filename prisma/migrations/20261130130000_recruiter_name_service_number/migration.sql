-- Recruiters get a full name and a service number. Both are mock data in this prototype; the service
-- number format (letters, digits and dashes) is a PROPOSED assumption, not the real ATM format.

ALTER TABLE "User" ADD COLUMN "fullName" TEXT;
ALTER TABLE "User" ADD COLUMN "serviceNumber" TEXT;

-- Existing recruiter accounts get clearly fake values so the rule below can hold
UPDATE "User"
SET "fullName" = 'Demo Recruiter ' || upper(substr(md5(id), 1, 4)),
    "serviceNumber" = 'DEMO-' || upper(substr(md5(id), 1, 8))
WHERE role = 'recruiter';

CREATE UNIQUE INDEX "User_serviceNumber_key" ON "User"("serviceNumber");

-- Recruiters must have both; applicants and the super admin have neither
ALTER TABLE "User" ADD CONSTRAINT user_recruiter_identity CHECK (
  (role = 'recruiter' AND "fullName" IS NOT NULL AND "serviceNumber" IS NOT NULL)
  OR (role <> 'recruiter' AND "fullName" IS NULL AND "serviceNumber" IS NULL)
);
