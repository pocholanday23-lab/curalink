-- CreateEnum
CREATE TYPE "ContractSource" AS ENUM ('UPLOADED', 'GENERATED');

-- AlterTable
ALTER TABLE "EmployeeContract" ADD COLUMN     "source" "ContractSource" NOT NULL DEFAULT 'UPLOADED',
ADD COLUMN     "serviceFeeUsd" DECIMAL(12,2),
ADD COLUMN     "agreementDate" DATE,
ADD COLUMN     "contractorName" TEXT,
ADD COLUMN     "contractorAddress" TEXT,
ADD COLUMN     "sowNotes" TEXT,
ADD COLUMN     "previousContractId" TEXT,
ALTER COLUMN "fileType" DROP NOT NULL,
ALTER COLUMN "fileSize" DROP NOT NULL,
ALTER COLUMN "fileData" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "EmployeeContract" ADD CONSTRAINT "EmployeeContract_previousContractId_fkey" FOREIGN KEY ("previousContractId") REFERENCES "EmployeeContract"("id") ON DELETE SET NULL ON UPDATE CASCADE;
