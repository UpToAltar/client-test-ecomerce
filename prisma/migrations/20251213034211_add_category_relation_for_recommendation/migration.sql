-- CreateEnum
CREATE TYPE "public"."RelationType" AS ENUM ('COMPATIBLE', 'ACCESSORY', 'CONSUMABLE', 'SUBSTITUTE');

-- CreateTable
CREATE TABLE "public"."CategoryRelation" (
    "id" TEXT NOT NULL,
    "sourceCategoryId" TEXT NOT NULL,
    "targetCategoryId" TEXT NOT NULL,
    "relationType" "public"."RelationType" NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "baseWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "description" VARCHAR(1000),
    "addToCartCount" INTEGER NOT NULL DEFAULT 0,
    "createOrderCount" INTEGER NOT NULL DEFAULT 0,
    "lastWeightUpdate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CategoryRelation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CategoryRelation_sourceCategoryId_idx" ON "public"."CategoryRelation"("sourceCategoryId");

-- CreateIndex
CREATE INDEX "CategoryRelation_targetCategoryId_idx" ON "public"."CategoryRelation"("targetCategoryId");

-- CreateIndex
CREATE INDEX "CategoryRelation_relationType_idx" ON "public"."CategoryRelation"("relationType");

-- CreateIndex
CREATE INDEX "CategoryRelation_weight_idx" ON "public"."CategoryRelation"("weight");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryRelation_sourceCategoryId_targetCategoryId_relation_key" ON "public"."CategoryRelation"("sourceCategoryId", "targetCategoryId", "relationType");

-- AddForeignKey
ALTER TABLE "public"."CategoryRelation" ADD CONSTRAINT "CategoryRelation_sourceCategoryId_fkey" FOREIGN KEY ("sourceCategoryId") REFERENCES "public"."Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CategoryRelation" ADD CONSTRAINT "CategoryRelation_targetCategoryId_fkey" FOREIGN KEY ("targetCategoryId") REFERENCES "public"."Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
