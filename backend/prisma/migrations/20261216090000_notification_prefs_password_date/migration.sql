-- AlterTable
ALTER TABLE "User" ADD COLUMN     "passwordChangedAt" TIMESTAMP(3),
ADD COLUMN     "notifySalaryEmail" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifySplitEmail" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifyTransferEmail" BOOLEAN NOT NULL DEFAULT true;
