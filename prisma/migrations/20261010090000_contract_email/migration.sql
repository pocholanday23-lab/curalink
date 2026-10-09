-- AlterEnum
ALTER TYPE "EmailKind" ADD VALUE 'CONTRACT';

-- AlterTable
ALTER TABLE "EmployeeContract" ADD COLUMN     "sentAt" TIMESTAMP(3);
