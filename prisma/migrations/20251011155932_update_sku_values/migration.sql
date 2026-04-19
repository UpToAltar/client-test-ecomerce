-- Update all SKU values from "Default" to "Black"
UPDATE "SKU"
SET "value" = 'Black'
WHERE "value" = 'Default';

-- You can also include SKUs with empty values if needed
UPDATE "SKU"
SET "value" = 'Black'
WHERE "value" = '' OR "value" IS NULL;