-- DropIndex
DROP INDEX "Application_applicantId_intakeId_key";

-- CreateIndex
CREATE INDEX "Application_applicantId_intakeId_idx" ON "Application"("applicantId", "intakeId");

-- One live application per applicant per intake. A withdrawn application does not count, so an applicant may
-- apply again while the intake is still open (the apply action checks the dates).
CREATE UNIQUE INDEX "Application_one_live_per_intake" ON "Application"("applicantId", "intakeId") WHERE status <> 'WITHDRAWN';
