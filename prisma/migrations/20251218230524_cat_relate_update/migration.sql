/*
  Warnings:

  - You are about to drop the column `addToCartCount` on the `CategoryRelation` table. All the data in the column will be lost.
  - You are about to drop the column `baseWeight` on the `CategoryRelation` table. All the data in the column will be lost.
  - You are about to drop the column `createOrderCount` on the `CategoryRelation` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `CategoryRelation` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `CategoryRelation` table. All the data in the column will be lost.
  - You are about to drop the column `lastWeightUpdate` on the `CategoryRelation` table. All the data in the column will be lost.
  - You are about to drop the column `weight` on the `CategoryRelation` table. All the data in the column will be lost.
  - The `relationType` column on the `CategoryRelation` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[sourceCategoryId,targetCategoryId]` on the table `CategoryRelation` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `confidence` to the `CategoryRelation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lift` to the `CategoryRelation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `support` to the `CategoryRelation` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."CategoryRelation_relationType_idx";

-- DropIndex
DROP INDEX "public"."CategoryRelation_sourceCategoryId_targetCategoryId_relation_key";

-- DropIndex
DROP INDEX "public"."CategoryRelation_targetCategoryId_idx";

-- DropIndex
DROP INDEX "public"."CategoryRelation_weight_idx";

-- AlterTable
ALTER TABLE "public"."CategoryRelation" DROP COLUMN "addToCartCount",
DROP COLUMN "baseWeight",
DROP COLUMN "createOrderCount",
DROP COLUMN "createdAt",
DROP COLUMN "description",
DROP COLUMN "lastWeightUpdate",
DROP COLUMN "weight",
ADD COLUMN     "confidence" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "lift" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "support" DOUBLE PRECISION NOT NULL,
DROP COLUMN "relationType",
ADD COLUMN     "relationType" TEXT NOT NULL DEFAULT 'RELATED';

-- CreateIndex
CREATE INDEX "CategoryRelation_lift_idx" ON "public"."CategoryRelation"("lift" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "CategoryRelation_sourceCategoryId_targetCategoryId_key" ON "public"."CategoryRelation"("sourceCategoryId", "targetCategoryId");
