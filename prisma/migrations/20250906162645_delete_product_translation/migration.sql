/*
  Warnings:

  - You are about to drop the column `productTranslations` on the `ProductSKUSnapshot` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."ProductSKUSnapshot" DROP COLUMN "productTranslations";
