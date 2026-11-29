-- Applications keep their core documents too (IC copy, certificate, photo and "other" uploads),
-- so applicants may replace files in their library at any time without changing what was
-- submitted. Catalogue documents keep their item; core documents have none.

ALTER TABLE "ApplicationDocument" ADD COLUMN IF NOT EXISTS "kind" "DocumentKind";
-- The write-once trigger is paused only for this one-off fill of the new column.
ALTER TABLE "ApplicationDocument" DISABLE TRIGGER application_document_no_update_delete;
UPDATE "ApplicationDocument" AS ad SET "kind" = d."kind" FROM "Document" AS d WHERE d.id = ad."documentId";
ALTER TABLE "ApplicationDocument" ENABLE TRIGGER application_document_no_update_delete;
ALTER TABLE "ApplicationDocument" ALTER COLUMN "kind" SET NOT NULL;
ALTER TABLE "ApplicationDocument" ALTER COLUMN "item" DROP NOT NULL;

CREATE UNIQUE INDEX "ApplicationDocument_applicationId_documentId_key"
  ON "ApplicationDocument"("applicationId", "documentId");

-- A catalogue item is set exactly for the catalogue kinds; core kinds and "other" have none.
ALTER TABLE "ApplicationDocument" DROP CONSTRAINT application_document_is_doc_item;
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT application_document_item_matches_kind CHECK (
  CASE
    WHEN "kind" IN ('IC_COPY', 'ACADEMIC_CERTIFICATE', 'PHOTO', 'OTHER') THEN item IS NULL
    ELSE item IS NOT NULL AND item::text = 'DOC_' || "kind"::text
  END
);

-- Existing applications take the core documents the applicant holds now: the closest record there
-- is of what they sent.
INSERT INTO "ApplicationDocument" (id, "applicationId", "kind", item, "documentId")
SELECT 'adoc_' || md5(a.id || d.id), a.id, d."kind", NULL, d.id
FROM "Application" AS a
JOIN "Document" AS d ON d."profileId" = a."applicantId"
WHERE d."supersededAt" IS NULL
  AND d."kind" IN ('IC_COPY', 'ACADEMIC_CERTIFICATE', 'PHOTO', 'OTHER');
