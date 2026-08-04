-- The audit log is append-only: reject UPDATE and DELETE at the database level.
CREATE OR REPLACE FUNCTION audit_log_block_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_no_update_delete
BEFORE UPDATE OR DELETE ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION audit_log_block_mutation();

-- Recruiters need a branch; other roles must not have one.
ALTER TABLE "User" ADD CONSTRAINT user_branch_matches_role
  CHECK ((role = 'recruiter' AND branch IS NOT NULL) OR (role <> 'recruiter' AND branch IS NULL));

-- Intake criteria invariants.
ALTER TABLE "Intake" ADD CONSTRAINT intake_weights_sum_100
  CHECK ("weightAcademic" + "weightAptitude" + "weightPhysical" + "weightInterview" = 100
         AND "weightAcademic" >= 0 AND "weightAptitude" >= 0
         AND "weightPhysical" >= 0 AND "weightInterview" >= 0);
ALTER TABLE "Intake" ADD CONSTRAINT intake_quota_positive CHECK (quota > 0);
ALTER TABLE "Intake" ADD CONSTRAINT intake_dates_ordered CHECK ("closesOn" >= "opensOn");
ALTER TABLE "Intake" ADD CONSTRAINT intake_age_range CHECK ("ageMin" >= 0 AND "ageMin" <= "ageMax");
ALTER TABLE "Intake" ADD CONSTRAINT intake_bmi_range CHECK ("bmiMin" > 0 AND "bmiMin" <= "bmiMax");

-- The run fraction divides by the applicant's time, so the benchmark must be positive.
ALTER TABLE "PhysicalBenchmark" ADD CONSTRAINT benchmark_run_positive CHECK ("maxRunSeconds" > 0);
ALTER TABLE "StageResult" ADD CONSTRAINT result_run_positive CHECK ("runSeconds" IS NULL OR "runSeconds" > 0);
