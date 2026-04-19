# Rule-Based Recommendation System Flow

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     API Request: GET /recommend/:userId              │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│              Fetch User Activity Logs (last 200)                     │
│                                                                       │
│  SELECT * FROM UserActivityLog                                       │
│  WHERE userId = :userId                                              │
│  ORDER BY createdAt DESC                                             │
│  LIMIT 200                                                           │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │  Activity Analysis   │
                    │                      │
                    │  Count Activities:   │
                    │  - VIEW_PRODUCT      │
                    │  - CREATE_ORDER      │
                    └──────────┬───────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│  No Activity │      │  Has Views   │      │ Has Orders   │
│              │      │  No Orders   │      │              │
└──────┬───────┘      └──────┬───────┘      └──────┬───────┘
       │                     │                      │
       │ Rule 1              │ Rule 2               │ Rule 3
       │                     │                      │
       ▼                     ▼                      ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  MOST VIEWED    │  │  SAME CATEGORY  │  │ RELATED CATEGORY│
│                 │  │                 │  │                 │
│ 1. Group by     │  │ 1. Extract      │  │ 1. Get recent   │
│    productId    │  │    viewed       │  │    orders (5)   │
│                 │  │    categories   │  │                 │
│ 2. Count        │  │                 │  │ 2. Find related │
│    VIEW_PRODUCT │  │ 2. Count views  │  │    categories   │
│                 │  │    per category │  │    (weight)     │
│ 3. Sort by      │  │                 │  │                 │
│    count DESC   │  │ 3. Find prods   │  │ 3. Get products │
│                 │  │    in those     │  │    from related │
│ 4. Filter       │  │    categories   │  │    categories   │
│    published    │  │                 │  │                 │
│                 │  │ 4. Exclude      │  │ 4. Exclude      │
│ Score:          │  │    viewed       │  │    purchased    │
│ = view_count    │  │                 │  │                 │
│                 │  │ Score:          │  │ Score:          │
│                 │  │ = cat_views×10  │  │ = weight×100    │
│                 │  │   + prod_views  │  │   + prod_views  │
└────────┬────────┘  └────────┬────────┘  └────────┬────────┘
         │                    │                     │
         │                    │                     │
         └────────────────────┼─────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  Enrich with    │
                    │  Product Details│
                    │                 │
                    │  - Brand        │
                    │  - Category     │
                    │  - Images       │
                    │  - Prices       │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  Sort by Score  │
                    │  Take Top N     │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  Return JSON    │
                    │  with:          │
                    │  - products[]   │
                    │  - type         │
                    │  - scores       │
                    └─────────────────┘
```

## Data Flow Example

### Example 1: New User Journey

```
User: user-abc (NEW)
└─> UserActivityLog: [] (empty)
    └─> Rule 1: MOST VIEWED
        └─> Query: Top viewed products
            ├─> Product A: 150 views → Score: 150
            ├─> Product B: 120 views → Score: 120
            ├─> Product C: 100 views → Score: 100
            └─> Return: [A, B, C, ...]
                └─> recommendationType: 'most_viewed'
```

### Example 2: Browser Journey

```
User: user-xyz (BROWSER)
└─> UserActivityLog:
    ├─> VIEW_PRODUCT: Laptop A (category: Laptops)
    ├─> VIEW_PRODUCT: Laptop B (category: Laptops)
    ├─> VIEW_PRODUCT: Monitor X (category: Monitors)
    └─> No CREATE_ORDER

└─> Rule 2: SAME CATEGORY
    └─> Extract categories:
        ├─> Laptops: 2 views
        └─> Monitors: 1 view

    └─> Find products in [Laptops, Monitors]
        ├─> Laptop C (not viewed)
        │   Score = (2 × 10) + 50 = 70
        │
        ├─> Monitor Y (not viewed)
        │   Score = (1 × 10) + 30 = 40
        │
        └─> Laptop D (not viewed)
            Score = (2 × 10) + 20 = 40

    └─> Return: [Laptop C, Monitor Y, Laptop D, ...]
        └─> recommendationType: 'same_category'
```

### Example 3: Buyer Journey

```
User: user-123 (BUYER)
└─> UserActivityLog:
    ├─> CREATE_ORDER: CPU Intel i9
    │   (category: computers.components.cpu)
    ├─> CREATE_ORDER: GPU RTX 4090
    │   (category: computers.components.gpu)
    └─> Multiple VIEW_PRODUCT activities

└─> Rule 3: RELATED CATEGORY
    └─> Get recent orders (last 5)
        └─> [CPU, GPU]

    └─> Find CategoryRelations:
        ├─> CPU → Motherboard (weight: 10)
        ├─> CPU → Cooler (weight: 9)
        ├─> GPU → Power Supply (weight: 9)
        └─> GPU → Monitor (weight: 8)

    └─> Aggregate weights:
        ├─> Motherboard: 10
        ├─> Cooler: 9
        ├─> Power Supply: 9
        └─> Monitor: 8

    └─> Find products in related categories:
        ├─> Motherboard MSI (not purchased)
        │   Score = (10 × 100) + 45 = 1045
        │
        ├─> Cooler Noctua (not purchased)
        │   Score = (9 × 100) + 30 = 930
        │
        └─> PSU Corsair (not purchased)
            Score = (9 × 100) + 25 = 925

    └─> Return: [Motherboard MSI, Cooler Noctua, PSU Corsair, ...]
        └─> recommendationType: 'related_category'
```

## CategoryRelation Weight System

```
┌─────────────────────────────────────────────────────────────┐
│                   CategoryRelation Table                     │
├─────────────────────────────────────────────────────────────┤
│ sourceCategoryId  │ targetCategoryId │ relationType │weight│
├───────────────────┼──────────────────┼──────────────┼──────┤
│ CPU               │ Motherboard      │ COMPATIBLE   │ 10.0 │
│ CPU               │ Cooler           │ COMPATIBLE   │  9.0 │
│ Motherboard       │ RAM              │ COMPATIBLE   │  8.0 │
│ GPU               │ Power Supply     │ COMPATIBLE   │  9.0 │
│ Laptop            │ Mouse            │ ACCESSORY    │  8.0 │
│ Laptop            │ Bag              │ ACCESSORY    │  9.0 │
│ Printer           │ Ink Cartridge    │ CONSUMABLE   │ 10.0 │
└───────────────────┴──────────────────┴──────────────┴──────┘
                              │
                              │ Used in Rule 3
                              ▼
              ┌────────────────────────────┐
              │   Weight Updates Over Time │
              │                            │
              │  Base Weight: 10.0         │
              │  + ADD_TO_CART: +0.5       │
              │  + CREATE_ORDER: +1.0      │
              │  - Monthly Decay: ×0.95    │
              │                            │
              │  Max Weight: 20.0          │
              │  Min Weight: base_weight   │
              └────────────────────────────┘
```

## Score Comparison

```
Scenario: User bought CPU, system recommends related products

Product          Category        Relation Weight  Product Views  Total Score
───────────────────────────────────────────────────────────────────────────
Motherboard A    Motherboard     10              45             1045 ⭐
Cooler X         Cooler          9               30             930
Power Supply Y   Power Supply    9               25             925
RAM Z            RAM             8               50             850
Monitor Q        Monitor         6               100            700
────────────────────────────────────────────────────────────────────────────
                                 ↑                ↑              ↑
                                 │                │              │
                        CategoryRelation      Popular       Final Score
                            weight × 100      products    (for ranking)
```

## Database Queries Overview

### Rule 1: Most Viewed

```sql
-- Step 1: Count views
SELECT "productId", COUNT(*) as view_count
FROM "UserActivityLog"
WHERE "activityType" = 'VIEW_PRODUCT'
  AND "productId" IS NOT NULL
GROUP BY "productId"
ORDER BY view_count DESC;

-- Step 2: Get product details
SELECT p.*, b.*, c.*
FROM "Product" p
WHERE p.id IN (...)
  AND p."deletedAt" IS NULL
  AND p."publishedAt" IS NOT NULL;
```

### Rule 2: Same Category

```sql
-- Step 1: Get user's viewed categories
SELECT DISTINCT p."categoryId"
FROM "UserActivityLog" ual
JOIN "Product" p ON p.id = ual."productId"
WHERE ual."userId" = :userId
  AND ual."activityType" = 'VIEW_PRODUCT';

-- Step 2: Get products in those categories
SELECT p.*, b.*, c.*
FROM "Product" p
WHERE p."categoryId" IN (...)
  AND p.id NOT IN (viewed_product_ids)
  AND p."deletedAt" IS NULL
  AND p."publishedAt" IS NOT NULL;
```

### Rule 3: Related Category

```sql
-- Step 1: Get recent purchases
SELECT p."categoryId"
FROM "UserActivityLog" ual
JOIN "Product" p ON p.id = ual."productId"
WHERE ual."userId" = :userId
  AND ual."activityType" = 'CREATE_ORDER'
ORDER BY ual."createdAt" DESC
LIMIT 5;

-- Step 2: Get related categories
SELECT cr.*, tc.*
FROM "CategoryRelation" cr
JOIN "Category" tc ON tc.id = cr."targetCategoryId"
WHERE cr."sourceCategoryId" IN (...)
ORDER BY cr."weight" DESC;

-- Step 3: Get products from related categories
SELECT p.*, b.*, c.*
FROM "Product" p
WHERE p."categoryId" IN (related_category_ids)
  AND p.id NOT IN (purchased_product_ids)
  AND p."deletedAt" IS NULL
  AND p."publishedAt" IS NOT NULL;
```

## Performance Characteristics

| Rule   | DB Queries | Avg Response Time | Cache TTL |
| ------ | ---------- | ----------------- | --------- |
| Rule 1 | 2 queries  | ~50ms             | 1 hour    |
| Rule 2 | 3 queries  | ~80ms             | 15 min    |
| Rule 3 | 4 queries  | ~120ms            | 10 min    |

## Fallback Chain

```
Rule 3 Failed
   ↓
   ├─> No recent orders?
   │   └─> Try Rule 2
   │       ↓
   │       ├─> No views?
   │       │   └─> Try Rule 1
   │       │       ↓
   │       │       ├─> No data?
   │       │       │   └─> Popular Products (by order count)
   │       │       │
   │       │       └─> Return most_viewed
   │       │
   │       └─> Return same_category
   │
   └─> Return related_category

Success!
```

---

This visualization helps understand:

- How data flows through the system
- When each rule is triggered
- How scoring works
- Database query patterns
- Performance considerations
