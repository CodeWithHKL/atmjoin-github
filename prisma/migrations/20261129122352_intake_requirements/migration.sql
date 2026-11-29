-- CreateEnum
CREATE TYPE "RequirementItem" AS ENUM ('DOC_SPM_CERTIFICATE', 'DOC_TRANSCRIPT', 'DOC_MUET_RESULT', 'DOC_DRIVING_LICENCE', 'DOC_PROFESSIONAL_CERTIFICATE', 'DOC_BIRTH_CERTIFICATE', 'NEXT_OF_KIN', 'MARITAL_STATUS', 'SPM_RESULTS', 'FIELD_OF_STUDY', 'DRIVING_LICENCE_CLASS', 'DECLARATIONS', 'SPORTS_COCURRICULAR');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DocumentKind" ADD VALUE 'SPM_CERTIFICATE';
ALTER TYPE "DocumentKind" ADD VALUE 'TRANSCRIPT';
ALTER TYPE "DocumentKind" ADD VALUE 'MUET_RESULT';
ALTER TYPE "DocumentKind" ADD VALUE 'DRIVING_LICENCE';
ALTER TYPE "DocumentKind" ADD VALUE 'PROFESSIONAL_CERTIFICATE';
ALTER TYPE "DocumentKind" ADD VALUE 'BIRTH_CERTIFICATE';

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "supersededAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ProfileAnswer" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "item" "RequirementItem" NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfileAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntakeRequirement" (
    "id" TEXT NOT NULL,
    "intakeId" TEXT NOT NULL,
    "item" "RequirementItem" NOT NULL,
    "required" BOOLEAN NOT NULL,

    CONSTRAINT "IntakeRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationAnswer" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "item" "RequirementItem" NOT NULL,
    "value" JSONB NOT NULL,

    CONSTRAINT "ApplicationAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationDocument" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "item" "RequirementItem" NOT NULL,
    "documentId" TEXT NOT NULL,

    CONSTRAINT "ApplicationDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProfileAnswer_profileId_item_key" ON "ProfileAnswer"("profileId", "item");

-- CreateIndex
CREATE UNIQUE INDEX "IntakeRequirement_intakeId_item_key" ON "IntakeRequirement"("intakeId", "item");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationAnswer_applicationId_item_key" ON "ApplicationAnswer"("applicationId", "item");

-- CreateIndex
CREATE INDEX "ApplicationDocument_documentId_idx" ON "ApplicationDocument"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationDocument_applicationId_item_key" ON "ApplicationDocument"("applicationId", "item");

-- AddForeignKey
ALTER TABLE "ProfileAnswer" ADD CONSTRAINT "ProfileAnswer_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ApplicantProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntakeRequirement" ADD CONSTRAINT "IntakeRequirement_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "Intake"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationAnswer" ADD CONSTRAINT "ApplicationAnswer_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT "ApplicationDocument_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT "ApplicationDocument_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A submitted application's answers and files are its record: never edited or removed.
-- To change them the applicant withdraws and applies again.
CREATE OR REPLACE FUNCTION application_submission_block_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% is written once at apply time', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER application_answer_no_update_delete
BEFORE UPDATE OR DELETE ON "ApplicationAnswer"
FOR EACH ROW EXECUTE FUNCTION application_submission_block_mutation();

CREATE TRIGGER application_document_no_update_delete
BEFORE UPDATE OR DELETE ON "ApplicationDocument"
FOR EACH ROW EXECUTE FUNCTION application_submission_block_mutation();

-- Files belong to DOC_ items; typed answers to the rest.
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT application_document_is_doc_item
  CHECK (item::text LIKE 'DOC\_%');
ALTER TABLE "ApplicationAnswer" ADD CONSTRAINT application_answer_is_info_item
  CHECK (item::text NOT LIKE 'DOC\_%');
ALTER TABLE "ProfileAnswer" ADD CONSTRAINT profile_answer_is_info_item
  CHECK (item::text NOT LIKE 'DOC\_%');
