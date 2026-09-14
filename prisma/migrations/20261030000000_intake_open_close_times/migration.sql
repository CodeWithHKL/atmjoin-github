-- Intake open and close become date-times. Existing dates keep their meaning: they
-- open at 00:00 and close at the end of 23:59 Malaysia time on the same calendar day.
ALTER TABLE "Intake" ADD COLUMN "opensAt" TIMESTAMPTZ(3);
ALTER TABLE "Intake" ADD COLUMN "closesAt" TIMESTAMPTZ(3);

UPDATE "Intake"
SET "opensAt" = ("opensOn"::timestamp) AT TIME ZONE 'Asia/Kuala_Lumpur',
    "closesAt" = ("closesOn"::timestamp + interval '23 hours 59 minutes 59.999 seconds') AT TIME ZONE 'Asia/Kuala_Lumpur';

ALTER TABLE "Intake" ALTER COLUMN "opensAt" SET NOT NULL;
ALTER TABLE "Intake" ALTER COLUMN "closesAt" SET NOT NULL;

ALTER TABLE "Intake" DROP CONSTRAINT intake_dates_ordered;
ALTER TABLE "Intake" DROP COLUMN "opensOn";
ALTER TABLE "Intake" DROP COLUMN "closesOn";

ALTER TABLE "Intake" ADD CONSTRAINT intake_times_ordered CHECK ("closesAt" > "opensAt");
