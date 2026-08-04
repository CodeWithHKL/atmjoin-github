-- CreateEnum
CREATE TYPE "Role" AS ENUM ('applicant', 'recruiter', 'super_admin');

-- CreateEnum
CREATE TYPE "Branch" AS ENUM ('ARMY', 'NAVY', 'AIR_FORCE');

-- CreateEnum
CREATE TYPE "Track" AS ENUM ('OFFICER', 'ENLISTMENT', 'SPECIALIST');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "EducationLevel" AS ENUM ('SPM', 'DIPLOMA', 'DEGREE');

-- CreateEnum
CREATE TYPE "IntakeStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "Stage" AS ENUM ('VERIFICATION', 'APTITUDE', 'MEDICAL', 'PHYSICAL', 'INTERVIEW');

-- CreateEnum
CREATE TYPE "ResultOutcome" AS ENUM ('PENDING', 'PASSED', 'FAILED', 'FLAGGED');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('IN_PROGRESS', 'SELECTED', 'WAITLISTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "OfferResponse" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateEnum
CREATE TYPE "DocumentKind" AS ENUM ('IC_COPY', 'ACADEMIC_CERTIFICATE', 'PHOTO', 'OTHER');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "branch" "Branch",
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicantProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "icNumber" TEXT NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "gender" "Gender" NOT NULL,
    "citizenMalaysian" BOOLEAN NOT NULL DEFAULT true,
    "education" "EducationLevel" NOT NULL,
    "cgpa" DECIMAL(3,2),
    "phone" TEXT,
    "address" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicantProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "kind" "DocumentKind" NOT NULL,
    "fileName" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Intake" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "branch" "Branch" NOT NULL,
    "track" "Track" NOT NULL,
    "title" TEXT NOT NULL,
    "quota" INTEGER NOT NULL,
    "opensOn" DATE NOT NULL,
    "closesOn" DATE NOT NULL,
    "location" TEXT NOT NULL,
    "status" "IntakeStatus" NOT NULL DEFAULT 'DRAFT',
    "completedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "weightAcademic" INTEGER NOT NULL,
    "weightAptitude" INTEGER NOT NULL,
    "weightPhysical" INTEGER NOT NULL,
    "weightInterview" INTEGER NOT NULL,
    "ageMin" INTEGER NOT NULL,
    "ageMax" INTEGER NOT NULL,
    "minEducation" "EducationLevel" NOT NULL,
    "minCgpa" DECIMAL(3,2),
    "aptitudePassScore" INTEGER NOT NULL,
    "minHeightCm" INTEGER NOT NULL,
    "bmiMin" DECIMAL(4,1) NOT NULL,
    "bmiMax" DECIMAL(4,1) NOT NULL,

    CONSTRAINT "Intake_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhysicalBenchmark" (
    "id" TEXT NOT NULL,
    "intakeId" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "maxRunSeconds" INTEGER NOT NULL,
    "minPushUps" INTEGER NOT NULL,
    "minSitUps" INTEGER NOT NULL,

    CONSTRAINT "PhysicalBenchmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntakeStage" (
    "id" TEXT NOT NULL,
    "intakeId" TEXT NOT NULL,
    "stage" "Stage" NOT NULL,
    "scheduledOn" DATE,
    "scheduledTime" TEXT,
    "venue" TEXT,
    "finalizedAt" TIMESTAMP(3),
    "finalizedById" TEXT,

    CONSTRAINT "IntakeStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "orderNo" SERIAL NOT NULL,
    "applicantId" TEXT NOT NULL,
    "intakeId" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "currentStage" "Stage" NOT NULL DEFAULT 'VERIFICATION',
    "rejectedAtStage" "Stage",
    "educationAtApply" "EducationLevel" NOT NULL,
    "cgpaAtApply" DECIMAL(3,2),
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMP(3),
    "offerResponse" "OfferResponse",
    "offerDeadline" DATE,
    "offerRespondedAt" TIMESTAMP(3),
    "promotedAt" TIMESTAMP(3),
    "rank" INTEGER,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StageResult" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "stage" "Stage" NOT NULL,
    "outcome" "ResultOutcome" NOT NULL DEFAULT 'PENDING',
    "remark" TEXT,
    "enteredById" TEXT,
    "enteredAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "aptitudeScore" INTEGER,
    "heightCm" INTEGER,
    "weightKg" DECIMAL(5,1),
    "doctorNote" TEXT,
    "runSeconds" INTEGER,
    "pushUps" INTEGER,
    "sitUps" INTEGER,
    "interviewScore" INTEGER,

    CONSTRAINT "StageResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "params" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL,
    "intakeId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" TEXT,
    "actorRole" "Role",
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "changedFields" TEXT[],
    "remark" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoginAttempt" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "success" BOOLEAN NOT NULL,

    CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeCounter" (
    "key" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CodeCounter_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicantProfile_userId_key" ON "ApplicantProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicantProfile_icNumber_key" ON "ApplicantProfile"("icNumber");

-- CreateIndex
CREATE INDEX "Document_profileId_idx" ON "Document"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "Intake_code_key" ON "Intake"("code");

-- CreateIndex
CREATE INDEX "Intake_branch_status_idx" ON "Intake"("branch", "status");

-- CreateIndex
CREATE INDEX "Intake_branch_track_idx" ON "Intake"("branch", "track");

-- CreateIndex
CREATE UNIQUE INDEX "PhysicalBenchmark_intakeId_gender_key" ON "PhysicalBenchmark"("intakeId", "gender");

-- CreateIndex
CREATE UNIQUE INDEX "IntakeStage_intakeId_stage_key" ON "IntakeStage"("intakeId", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "Application_code_key" ON "Application"("code");

-- CreateIndex
CREATE INDEX "Application_intakeId_status_currentStage_idx" ON "Application"("intakeId", "status", "currentStage");

-- CreateIndex
CREATE UNIQUE INDEX "Application_applicantId_intakeId_key" ON "Application"("applicantId", "intakeId");

-- CreateIndex
CREATE UNIQUE INDEX "StageResult_code_key" ON "StageResult"("code");

-- CreateIndex
CREATE UNIQUE INDEX "StageResult_applicationId_stage_key" ON "StageResult"("applicationId", "stage");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "Announcement_intakeId_idx" ON "Announcement"("intakeId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_at_idx" ON "AuditLog"("at");

-- CreateIndex
CREATE INDEX "LoginAttempt_key_at_idx" ON "LoginAttempt"("key", "at");

-- AddForeignKey
ALTER TABLE "ApplicantProfile" ADD CONSTRAINT "ApplicantProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ApplicantProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Intake" ADD CONSTRAINT "Intake_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalBenchmark" ADD CONSTRAINT "PhysicalBenchmark_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "Intake"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntakeStage" ADD CONSTRAINT "IntakeStage_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "Intake"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "ApplicantProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "Intake"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StageResult" ADD CONSTRAINT "StageResult_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StageResult" ADD CONSTRAINT "StageResult_enteredById_fkey" FOREIGN KEY ("enteredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "Intake"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
