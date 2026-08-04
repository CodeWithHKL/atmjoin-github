/*
  Warnings:

  - Added the required column `contentType` to the `Document` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sizeBytes` to the `Document` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "contentType" TEXT NOT NULL,
ADD COLUMN     "sizeBytes" INTEGER NOT NULL;
