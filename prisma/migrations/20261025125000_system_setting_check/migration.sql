-- The cap is a count of applications, so it must be at least 1 (matches APPLICATION_CAP_RANGE in lib/settings.ts).
ALTER TABLE "SystemSetting" ADD CONSTRAINT "SystemSetting_intValue_positive" CHECK ("intValue" >= 1);
