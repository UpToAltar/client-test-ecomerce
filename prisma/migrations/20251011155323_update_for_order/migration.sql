/*
  Warnings:

  - The primary key for the `Payment` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `Payment` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Changed the type of `paymentId` on the `Order` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "public"."OrderShippingStatus" AS ENUM ('DRAFT', 'ENQUEUED', 'CREATED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."VoucherType" AS ENUM ('SHOP', 'PRODUCT', 'PLATFORM', 'CATEGORY', 'BRAND');

-- CreateEnum
CREATE TYPE "public"."DisplayType" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "public"."DiscountType" AS ENUM ('FIX_AMOUNT', 'PERCENTAGE');

-- CreateEnum
CREATE TYPE "public"."DiscountStatus" AS ENUM ('DRAFT', 'INACTIVE', 'ACTIVE', 'EXPIRED');

-- CreateEnum
CREATE TYPE "public"."DiscountApplyType" AS ENUM ('ALL', 'SPECIFIC');

-- CreateEnum
CREATE TYPE "public"."AddressType" AS ENUM ('HOME', 'OFFICE', 'OTHER');

-- DropForeignKey
ALTER TABLE "public"."Order" DROP CONSTRAINT "Order_paymentId_fkey";

-- AlterTable
ALTER TABLE "public"."Brand" ADD COLUMN     "discountId" TEXT;

-- AlterTable
ALTER TABLE "public"."Category" ADD COLUMN     "discountId" TEXT;

-- AlterTable
ALTER TABLE "public"."Order" DROP COLUMN "paymentId",
ADD COLUMN     "paymentId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "public"."Payment" DROP CONSTRAINT "Payment_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "Payment_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."Product" ADD COLUMN     "discountId" TEXT;

-- CreateTable
CREATE TABLE "public"."DiscountSnapshot" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(500) NOT NULL,
    "description" TEXT,
    "value" INTEGER NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "maxDiscountValue" INTEGER,
    "discountAmount" INTEGER NOT NULL,
    "minOrderValue" INTEGER NOT NULL,
    "targetInfo" JSONB,
    "discountId" TEXT,
    "orderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "discountApplyType" "public"."DiscountApplyType" NOT NULL,
    "discountType" "public"."DiscountType" NOT NULL,
    "displayType" "public"."DisplayType" NOT NULL,
    "isPlatform" BOOLEAN NOT NULL,
    "voucherType" "public"."VoucherType" NOT NULL,

    CONSTRAINT "DiscountSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Discount" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(500) NOT NULL,
    "description" TEXT DEFAULT '',
    "value" INTEGER NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "usesCount" INTEGER NOT NULL DEFAULT 0,
    "usersUsed" TEXT[],
    "maxUsesPerUser" INTEGER NOT NULL DEFAULT 0,
    "minOrderValue" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "updatedById" TEXT,
    "maxUses" INTEGER NOT NULL DEFAULT 0,
    "shopId" TEXT,
    "maxDiscountValue" INTEGER,
    "displayType" "public"."DisplayType" NOT NULL DEFAULT 'PUBLIC',
    "voucherType" "public"."VoucherType" NOT NULL DEFAULT 'SHOP',
    "isPlatform" BOOLEAN NOT NULL DEFAULT false,
    "discountApplyType" "public"."DiscountApplyType" NOT NULL DEFAULT 'ALL',
    "discountStatus" "public"."DiscountStatus" NOT NULL DEFAULT 'DRAFT',
    "discountType" "public"."DiscountType" NOT NULL DEFAULT 'FIX_AMOUNT',

    CONSTRAINT "Discount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."OrderShipping" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderCode" TEXT,
    "serviceId" INTEGER,
    "serviceTypeId" INTEGER,
    "configFeeId" TEXT,
    "extraCostId" TEXT,
    "weight" INTEGER,
    "length" INTEGER,
    "width" INTEGER,
    "height" INTEGER,
    "shippingFee" INTEGER,
    "codAmount" INTEGER,
    "expectedDeliveryTime" TIMESTAMP(3),
    "trackingUrl" TEXT,
    "status" "public"."OrderShippingStatus",
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "fromAddress" TEXT,
    "fromName" TEXT,
    "fromPhone" TEXT,
    "fromProvinceName" TEXT,
    "fromDistrictName" TEXT,
    "fromWardName" TEXT,
    "fromDistrictId" INTEGER,
    "fromWardCode" TEXT,
    "toAddress" TEXT,
    "toName" TEXT,
    "toPhone" TEXT,
    "toDistrictId" INTEGER,
    "toWardCode" TEXT,
    "note" TEXT,
    "requiredNote" TEXT,
    "pickShift" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUpdatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderShipping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Address" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(500) NOT NULL,
    "recipient" VARCHAR(500),
    "phoneNumber" VARCHAR(50),
    "province" VARCHAR(200) NOT NULL,
    "district" VARCHAR(200) NOT NULL,
    "ward" VARCHAR(200) NOT NULL,
    "provinceId" INTEGER,
    "districtId" INTEGER,
    "wardCode" VARCHAR(20),
    "street" VARCHAR(500) NOT NULL,
    "addressType" "public"."AddressType" NOT NULL DEFAULT 'HOME',
    "createdById" TEXT NOT NULL,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedById" TEXT,

    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserAddress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "addressId" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserAddress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiscountSnapshot_orderId_idx" ON "public"."DiscountSnapshot"("orderId");

-- CreateIndex
CREATE INDEX "DiscountSnapshot_discountId_idx" ON "public"."DiscountSnapshot"("discountId");

-- CreateIndex
CREATE UNIQUE INDEX "Discount_code_key" ON "public"."Discount"("code");

-- CreateIndex
CREATE INDEX "Discount_deletedAt_idx" ON "public"."Discount"("deletedAt");

-- CreateIndex
CREATE INDEX "Discount_discountStatus_deletedAt_idx" ON "public"."Discount"("discountStatus", "deletedAt");

-- CreateIndex
CREATE INDEX "Discount_startDate_endDate_idx" ON "public"."Discount"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "Discount_code_idx" ON "public"."Discount"("code");

-- CreateIndex
CREATE INDEX "Discount_shopId_idx" ON "public"."Discount"("shopId");

-- CreateIndex
CREATE INDEX "Discount_createdById_idx" ON "public"."Discount"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "OrderShipping_orderId_key" ON "public"."OrderShipping"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "OrderShipping_orderCode_key" ON "public"."OrderShipping"("orderCode");

-- CreateIndex
CREATE INDEX "OrderShipping_status_idx" ON "public"."OrderShipping"("status");

-- CreateIndex
CREATE INDEX "UserAddress_userId_idx" ON "public"."UserAddress"("userId");

-- CreateIndex
CREATE INDEX "UserAddress_addressId_idx" ON "public"."UserAddress"("addressId");

-- CreateIndex
CREATE UNIQUE INDEX "UserAddress_userId_addressId_key" ON "public"."UserAddress"("userId", "addressId");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "public"."Order"("userId");

-- CreateIndex
CREATE INDEX "Order_shopId_idx" ON "public"."Order"("shopId");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "public"."Order"("createdAt");

-- CreateIndex
CREATE INDEX "Order_userId_status_idx" ON "public"."Order"("userId", "status");

-- CreateIndex
CREATE INDEX "idx_order_user_status_date" ON "public"."Order"("userId", "status", "createdAt", "deletedAt");

-- CreateIndex
CREATE INDEX "Payment_status_idx" ON "public"."Payment"("status");

-- CreateIndex
CREATE INDEX "Payment_createdAt_idx" ON "public"."Payment"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "public"."Discount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Category" ADD CONSTRAINT "Category_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "public"."Discount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Brand" ADD CONSTRAINT "Brand_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "public"."Discount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DiscountSnapshot" ADD CONSTRAINT "DiscountSnapshot_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "public"."Discount"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."DiscountSnapshot" ADD CONSTRAINT "DiscountSnapshot_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."Order"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."Discount" ADD CONSTRAINT "Discount_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."Discount" ADD CONSTRAINT "Discount_deletedById_fkey" FOREIGN KEY ("deletedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."Discount" ADD CONSTRAINT "Discount_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."Discount" ADD CONSTRAINT "Discount_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "public"."Payment"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."OrderShipping" ADD CONSTRAINT "OrderShipping_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserAddress" ADD CONSTRAINT "UserAddress_addressId_fkey" FOREIGN KEY ("addressId") REFERENCES "public"."Address"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserAddress" ADD CONSTRAINT "UserAddress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
