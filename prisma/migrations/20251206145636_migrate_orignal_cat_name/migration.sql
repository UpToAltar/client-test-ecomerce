-- Step 1: Update all NULL values to empty string
UPDATE "Category" SET "originalName" = '' WHERE "originalName" IS NULL;

-- Step 2: Make the column required with default value
ALTER TABLE "Category" ALTER COLUMN "originalName" SET NOT NULL;
ALTER TABLE "Category" ALTER COLUMN "originalName" SET DEFAULT 'x';