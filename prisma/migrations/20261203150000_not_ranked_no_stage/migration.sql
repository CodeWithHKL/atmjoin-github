-- Applicants rejected at final selection after passing the interview were not ranked inside the quota: they failed
-- no stage, so they keep no rejection stage (owner's decision 2026-12-03). A passed interview result tells them apart
-- from those who failed the interview.
UPDATE "Application" AS a
SET "rejectedAtStage" = NULL
WHERE a."status" = 'REJECTED'
  AND a."rejectedAtStage" = 'INTERVIEW'
  AND EXISTS (
    SELECT 1 FROM "StageResult" AS r
    WHERE r."applicationId" = a."id" AND r."stage" = 'INTERVIEW' AND r."outcome" = 'PASSED'
  );
