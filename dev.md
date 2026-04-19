Run db first time

```
npm run migrate
```

Run db after update schema

```
npm run migrate
```

Create migration file to update data

```
npx prisma migrate dev --create-only --name update_sku_values
```

Write file content. Example:

```
-- Update all SKU values from "Default" to "Black"
UPDATE "SKU"
SET "value" = 'Black'
WHERE "value" = 'Default';

-- You can also include SKUs with empty values if needed
UPDATE "SKU"
SET "value" = 'Black'
WHERE "value" = '' OR "value" IS NULL;
```

Run migration file

```
npx prisma migrate dev
```

Migrate data
npm run migrate -- --create-only
write code
npm run migrate
