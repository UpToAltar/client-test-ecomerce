/*
  Warnings:

  - The values [WRITE_REVIEW] on the enum `ActivityType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "public"."ActivityType_new" AS ENUM ('VIEW_PRODUCT', 'ADD_TO_CART', 'REMOVE_FROM_CART', 'CREATE_ORDER');
ALTER TABLE "public"."UserActivityLog" ALTER COLUMN "activityType" TYPE "public"."ActivityType_new" USING ("activityType"::text::"public"."ActivityType_new");
ALTER TYPE "public"."ActivityType" RENAME TO "ActivityType_old";
ALTER TYPE "public"."ActivityType_new" RENAME TO "ActivityType";
DROP TYPE "public"."ActivityType_old";
COMMIT;
