/*
  Warnings:

  - You are about to drop the column `discountId` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `discountId` on the `Category` table. All the data in the column will be lost.
  - The primary key for the `Payment` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `discountId` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `specifications` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `ProductSKUSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `dateOfBirth` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `Address` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `BrandTranslation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CategoryTranslation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Discount` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DiscountSnapshot` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Language` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProductTranslation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `UserAddress` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `UserTranslation` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."Brand" DROP CONSTRAINT "Brand_discountId_fkey";

-- DropForeignKey
ALTER TABLE "public"."BrandTranslation" DROP CONSTRAINT "BrandTranslation_brandId_fkey";

-- DropForeignKey
ALTER TABLE "public"."BrandTranslation" DROP CONSTRAINT "BrandTranslation_createdById_fkey";

-- DropForeignKey
ALTER TABLE "public"."BrandTranslation" DROP CONSTRAINT "BrandTranslation_deletedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."BrandTranslation" DROP CONSTRAINT "BrandTranslation_languageId_fkey";

-- DropForeignKey
ALTER TABLE "public"."BrandTranslation" DROP CONSTRAINT "BrandTranslation_updatedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."Category" DROP CONSTRAINT "Category_discountId_fkey";

-- DropForeignKey
ALTER TABLE "public"."CategoryTranslation" DROP CONSTRAINT "CategoryTranslation_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "public"."CategoryTranslation" DROP CONSTRAINT "CategoryTranslation_createdById_fkey";

-- DropForeignKey
ALTER TABLE "public"."CategoryTranslation" DROP CONSTRAINT "CategoryTranslation_deletedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."CategoryTranslation" DROP CONSTRAINT "CategoryTranslation_languageId_fkey";

-- DropForeignKey
ALTER TABLE "public"."CategoryTranslation" DROP CONSTRAINT "CategoryTranslation_updatedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."Discount" DROP CONSTRAINT "Discount_createdById_fkey";

-- DropForeignKey
ALTER TABLE "public"."Discount" DROP CONSTRAINT "Discount_deletedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."Discount" DROP CONSTRAINT "Discount_shopId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Discount" DROP CONSTRAINT "Discount_updatedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."DiscountSnapshot" DROP CONSTRAINT "DiscountSnapshot_discountId_fkey";

-- DropForeignKey
ALTER TABLE "public"."DiscountSnapshot" DROP CONSTRAINT "DiscountSnapshot_orderId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Language" DROP CONSTRAINT "Language_createdById_fkey";

-- DropForeignKey
ALTER TABLE "public"."Language" DROP CONSTRAINT "Language_deletedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."Language" DROP CONSTRAINT "Language_updatedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."Order" DROP CONSTRAINT "Order_paymentId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Product" DROP CONSTRAINT "Product_brandId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Product" DROP CONSTRAINT "Product_discountId_fkey";

-- DropForeignKey
ALTER TABLE "public"."ProductTranslation" DROP CONSTRAINT "ProductTranslation_createdById_fkey";

-- DropForeignKey
ALTER TABLE "public"."ProductTranslation" DROP CONSTRAINT "ProductTranslation_deletedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."ProductTranslation" DROP CONSTRAINT "ProductTranslation_languageId_fkey";

-- DropForeignKey
ALTER TABLE "public"."ProductTranslation" DROP CONSTRAINT "ProductTranslation_productId_fkey";

-- DropForeignKey
ALTER TABLE "public"."ProductTranslation" DROP CONSTRAINT "ProductTranslation_updatedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserAddress" DROP CONSTRAINT "UserAddress_addressId_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserAddress" DROP CONSTRAINT "UserAddress_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserTranslation" DROP CONSTRAINT "UserTranslation_createdById_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserTranslation" DROP CONSTRAINT "UserTranslation_deletedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserTranslation" DROP CONSTRAINT "UserTranslation_languageId_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserTranslation" DROP CONSTRAINT "UserTranslation_updatedById_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserTranslation" DROP CONSTRAINT "UserTranslation_userId_fkey";

-- DropIndex
DROP INDEX "public"."CartItem_skuId_idx";

-- DropIndex
DROP INDEX "public"."Device_isActive_idx";

-- DropIndex
DROP INDEX "public"."Device_lastActive_idx";

-- DropIndex
DROP INDEX "public"."Device_userId_idx";

-- DropIndex
DROP INDEX "public"."Message_createdAt_idx";

-- DropIndex
DROP INDEX "public"."Message_fromUserId_idx";

-- DropIndex
DROP INDEX "public"."Message_toUserId_idx";

-- DropIndex
DROP INDEX "public"."Order_createdAt_idx";

-- DropIndex
DROP INDEX "public"."Order_shopId_idx";

-- DropIndex
DROP INDEX "public"."Order_userId_idx";

-- DropIndex
DROP INDEX "public"."Order_userId_status_idx";

-- DropIndex
DROP INDEX "public"."idx_order_user_status_date";

-- DropIndex
DROP INDEX "public"."Payment_createdAt_idx";

-- DropIndex
DROP INDEX "public"."Payment_status_idx";

-- DropIndex
DROP INDEX "public"."Product_brandId_idx";

-- DropIndex
DROP INDEX "public"."Product_createdById_idx";

-- DropIndex
DROP INDEX "public"."Product_publishedAt_deletedAt_idx";

-- DropIndex
DROP INDEX "public"."Product_publishedAt_idx";

-- DropIndex
DROP INDEX "public"."idx_product_search_optimized";

-- DropIndex
DROP INDEX "public"."ProductSKUSnapshot_orderId_idx";

-- DropIndex
DROP INDEX "public"."Review_createdAt_idx";

-- DropIndex
DROP INDEX "public"."idx_review_product_rating_date";

-- DropIndex
DROP INDEX "public"."idx_sku_price_stock";

-- DropIndex
DROP INDEX "public"."User_email_key";

-- DropIndex
DROP INDEX "public"."User_phoneNumber_key";

-- DropIndex
DROP INDEX "public"."idx_user_email_phone_status";

-- AlterTable
ALTER TABLE "public"."Brand" DROP COLUMN "discountId";

-- AlterTable
ALTER TABLE "public"."Category" DROP COLUMN "discountId";

-- AlterTable
ALTER TABLE "public"."Order" ALTER COLUMN "paymentId" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "public"."Payment" DROP CONSTRAINT "Payment_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "Payment_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Payment_id_seq";

-- AlterTable
ALTER TABLE "public"."Product" DROP COLUMN "discountId",
DROP COLUMN "specifications";

-- AlterTable
ALTER TABLE "public"."ProductSKUSnapshot" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "public"."User" DROP COLUMN "dateOfBirth";

-- DropTable
DROP TABLE "public"."Address";

-- DropTable
DROP TABLE "public"."BrandTranslation";

-- DropTable
DROP TABLE "public"."CategoryTranslation";

-- DropTable
DROP TABLE "public"."Discount";

-- DropTable
DROP TABLE "public"."DiscountSnapshot";

-- DropTable
DROP TABLE "public"."Language";

-- DropTable
DROP TABLE "public"."ProductTranslation";

-- DropTable
DROP TABLE "public"."UserAddress";

-- DropTable
DROP TABLE "public"."UserTranslation";

-- DropEnum
DROP TYPE "public"."AddressType";

-- DropEnum
DROP TYPE "public"."DiscountApplyType";

-- DropEnum
DROP TYPE "public"."DiscountStatus";

-- DropEnum
DROP TYPE "public"."DiscountType";

-- DropEnum
DROP TYPE "public"."DisplayType";

-- DropEnum
DROP TYPE "public"."VoucherType";

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "public"."Brand"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "public"."Payment"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
