-- AlterEnum
ALTER TYPE "IntakeStatus" ADD VALUE 'CANCELLED';

-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "withdrawnByCancel" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Intake" ADD COLUMN     "cancelReason" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3);
