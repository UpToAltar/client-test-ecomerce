/*
  Warnings:

  - You are about to drop the `PaymentTransaction` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Payment" ADD COLUMN     "accountNumber" VARCHAR(100),
ADD COLUMN     "accumulated" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "amountIn" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "amountOut" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "body" TEXT,
ADD COLUMN     "code" VARCHAR(250),
ADD COLUMN     "gateway" VARCHAR(100),
ADD COLUMN     "referenceNumber" VARCHAR(255),
ADD COLUMN     "subAccount" VARCHAR(250),
ADD COLUMN     "transactionContent" TEXT,
ADD COLUMN     "transactionDate" TIMESTAMP(3);

-- DropTable
DROP TABLE "public"."PaymentTransaction";

-- CreateIndex
CREATE INDEX "Payment_referenceNumber_idx" ON "public"."Payment"("referenceNumber");
