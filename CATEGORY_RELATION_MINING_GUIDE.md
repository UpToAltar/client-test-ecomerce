# Category Relation Mining System

## Overview

Hệ thống Association Rule Mining sử dụng **Market Basket Analysis (Apriori Algorithm)** để phát hiện mối quan hệ giữa các categories dựa trên hành vi người dùng.

## Core Metrics

### 1. **Lift** (Primary Metric)

```
Lift(A → B) = P(A ∩ B) / (P(A) × P(B))
```

- **Lift > 1**: Categories có liên quan tích cực
- **Lift = 1**: Độc lập hoàn toàn
- **Lift < 1**: Có tương quan âm (thường không xảy ra)

**Interpretation:**

- `Lift = 1.2`: Mua A tăng 20% xác suất mua B
- `Lift = 2.0`: Mua A tăng gấp đôi xác suất mua B
- `Lift = 5.0`: Rất mạnh - hầu như luôn mua cùng nhau

### 2. **Confidence**

```
Confidence(A → B) = P(B|A) = P(A ∩ B) / P(A)
```

- Xác suất mua B khi đã mua A
- Range: [0, 1]
- `0.85` = 85% người mua A cũng mua B

### 3. **Support**

```
Support(A ∩ B) = P(A ∩ B) = Count(A ∩ B) / Total Transactions
```

- Độ phổ biến của cặp items
- Range: [0, 1]
- `0.01` = Xuất hiện trong 1% transactions

## Database Schema

### CategoryRelation (Mining Results)

```prisma
model CategoryRelation {
  id               String   @id

  sourceCategoryId String
  targetCategoryId String

  relationType     String   // "RELATED", "ACCESSORY", "COMPATIBLE"

  lift             Float    // Primary metric for ranking
  confidence       Float    // Reliability measure
  support          Float    // Popularity measure

  updatedAt        DateTime

  @@unique([sourceCategoryId, targetCategoryId])
  @@index([lift(sort: Desc)]) // Fast "Top Related" queries
}
```

### RelationType Classification

Automatically assigned based on Lift:

- **Lift ≥ 5.0** → `COMPATIBLE` (Very strong - almost always together)
- **Lift ≥ 3.0** → `ACCESSORY` (Strong - frequently together)
- **Lift ≥ 1.2** → `RELATED` (Moderate - above random)

## API Endpoints

### 1. Run Mining Job

```bash
POST /recommendation/mining/run
Content-Type: application/json

{
  "minSupport": 0.001,      # Default: 0.001 (0.1%)
  "minConfidence": 0.1,     # Default: 0.1 (10%)
  "minLift": 1.2,           # Default: 1.2 (20% increase)
  "activityTypes": [        # Default: all types
    "VIEW_PRODUCT",
    "ADD_TO_CART",
    "CREATE_ORDER"
  ],
  "timeWindow": 90          # Days (optional, default: all time)
}
```

**Response:**

```json
{
  "success": true,
  "message": "Category relations updated successfully",
  "stats": {
    "totalSessions": 22378,
    "totalPairs": 1523,
    "validPairs": 287,
    "upserted": 287,
    "topRelations": [
      {
        "source": "cat-uuid-1",
        "target": "cat-uuid-2",
        "lift": "5.23",
        "confidence": "0.85",
        "support": "0.0123"
      }
    ]
  }
}
```

### 2. Get Mining Statistics

```bash
GET /recommendation/mining/stats
```

**Response:**

```json
{
  "success": true,
  "data": {
    "totalActivities": 150000,
    "totalCategories": 156,
    "totalRelations": 287,
    "totalUsers": 22378,
    "avgActivitiesPerUser": 6.7
  }
}
```

## Mining Algorithm

### Step 1: Build User Sessions (Baskets)

```typescript
// Group activities by userId + date
Session = {
  userId: 'user-123',
  date: '2025-12-18',
  categories: ['cat-A', 'cat-B', 'cat-C']
}
```

### Step 2: Calculate Category Frequencies

```typescript
categoryFreq = {
  'cat-A': 1000, // Appeared in 1000 sessions
  'cat-B': 800,
  'cat-C': 500
}
```

### Step 3: Mine Category Pairs

```typescript
// Generate all pairs in each session
Session ["cat-A", "cat-B", "cat-C"] produces:
  - A → B (co-occurrence)
  - B → A (co-occurrence)
  - A → C
  - C → A
  - B → C
  - C → B
```

### Step 4: Calculate Metrics

```typescript
For pair (A → B):
  support_A = freq(A) / total_sessions
  support_B = freq(B) / total_sessions
  support_AB = freq(A ∩ B) / total_sessions

  confidence = support_AB / support_A
  lift = support_AB / (support_A × support_B)
```

### Step 5: Filter & Update

```typescript
// Keep only pairs meeting thresholds
IF (support >= minSupport
    AND confidence >= minConfidence
    AND lift >= minLift) {

  // Upsert to CategoryRelation table
  UPSERT CategoryRelation {
    sourceCategoryId: A,
    targetCategoryId: B,
    lift: calculated_lift,
    confidence: calculated_confidence,
    support: calculated_support,
    relationType: auto_classify(lift)
  }
}
```

## Usage Examples

### Example 1: Mine with Default Settings

```bash
curl -X POST http://localhost:3000/recommendation/mining/run \
  -H "Content-Type: application/json" \
  -d '{}'
```

### Example 2: Strict Thresholds (High Quality)

```bash
curl -X POST http://localhost:3000/recommendation/mining/run \
  -H "Content-Type: application/json" \
  -d '{
    "minSupport": 0.01,
    "minConfidence": 0.5,
    "minLift": 2.0
  }'
```

### Example 3: Only CREATE_ORDER Events

```bash
curl -X POST http://localhost:3000/recommendation/mining/run \
  -H "Content-Type: application/json" \
  -d '{
    "activityTypes": ["CREATE_ORDER"],
    "minLift": 1.5
  }'
```

### Example 4: Recent Activity Only (Last 30 Days)

```bash
curl -X POST http://localhost:3000/recommendation/mining/run \
  -H "Content-Type: application/json" \
  -d '{
    "timeWindow": 30
  }'
```

## Query Recommendations

### Get Top Related Categories

```typescript
// Get top 10 related categories for a given category
const related = await prisma.categoryRelation.findMany({
  where: {
    sourceCategoryId: 'cat-uuid'
  },
  orderBy: {
    lift: 'desc'
  },
  take: 10,
  include: {
    targetCategory: true
  }
})
```

### Filter by Relation Type

```typescript
// Get only COMPATIBLE relations (very strong)
const compatible = await prisma.categoryRelation.findMany({
  where: {
    sourceCategoryId: 'cat-uuid',
    relationType: 'COMPATIBLE',
    lift: { gte: 5.0 }
  },
  orderBy: {
    lift: 'desc'
  }
})
```

### Bidirectional Lookup

```typescript
// Find all relations (both directions)
const allRelated = await prisma.categoryRelation.findMany({
  where: {
    OR: [{ sourceCategoryId: 'cat-uuid' }, { targetCategoryId: 'cat-uuid' }],
    lift: { gte: 1.5 }
  },
  orderBy: {
    lift: 'desc'
  }
})
```

## Performance Optimization

### Indexes

```prisma
@@index([sourceCategoryId])
@@index([lift(sort: Desc)])
```

- Fast lookup by source category
- Fast "Top N" queries by lift

### Batch Processing

```typescript
// Process in batches for large datasets
const BATCH_SIZE = 1000
for (let i = 0; i < validPairs.length; i += BATCH_SIZE) {
  const batch = validPairs.slice(i, i + BATCH_SIZE)
  await Promise.all(batch.map((pair) => upsertRelation(pair)))
}
```

## Expected Results (After Seeding)

### Synthetic Data Ground Truth

After running `npm run seed:synthetic-activity-logs`:

**Top Expected Relations:**

```
computers.components.cpu → computers.components.motherboard
  Lift: ~5.67, Confidence: ~0.85, Support: ~0.015

computers.desktop → computers.peripherals.monitor
  Lift: ~5.23, Confidence: ~0.85, Support: ~0.012

construction.tools.drill → apparel.glove
  Lift: ~4.89, Confidence: ~0.85, Support: ~0.008
```

### Verification Query

```sql
SELECT
  sc.name as source_category,
  tc.name as target_category,
  cr."relationType",
  cr.lift,
  cr.confidence,
  cr.support
FROM "CategoryRelation" cr
JOIN "Category" sc ON cr."sourceCategoryId" = sc.id
JOIN "Category" tc ON cr."targetCategoryId" = tc.id
ORDER BY cr.lift DESC
LIMIT 20;
```

## Troubleshooting

### Issue: No Relations Found

**Symptoms:** `validPairs: 0` in response

**Solutions:**

1. Lower thresholds: `minSupport: 0.0001, minLift: 1.0`
2. Check if UserActivityLog has data
3. Verify products have categoryId set
4. Run seeding script first

### Issue: Too Many Relations

**Symptoms:** `validPairs: 10000+`

**Solutions:**

1. Increase thresholds: `minLift: 2.0, minConfidence: 0.3`
2. Use shorter time window: `timeWindow: 30`
3. Filter by activity type: `activityTypes: ["CREATE_ORDER"]`

### Issue: Low Lift Values

**Symptoms:** All lift values < 1.5

**Solutions:**

1. Data not following patterns (random)
2. Need more synthetic seeding
3. Categories too broad (need subdivision)

## Scheduled Jobs

### Setup Cron Job (Recommended)

```typescript
// Run mining every night at 2 AM
@Cron('0 2 * * *')
async scheduledMining() {
  await this.miningService.mineAndUpdateCategoryRelations({
    minSupport: 0.001,
    minConfidence: 0.1,
    minLift: 1.2,
    timeWindow: 90 // Last 3 months
  })
}
```

## Metrics Interpretation Guide

### Support Thresholds

- `> 0.01`: Very popular combination
- `0.001 - 0.01`: Moderately popular
- `< 0.001`: Rare but potentially valuable

### Confidence Thresholds

- `> 0.7`: Very reliable rule
- `0.3 - 0.7`: Moderately reliable
- `< 0.3`: Weak reliability

### Lift Thresholds

- `> 5.0`: Extremely strong association (MUST recommend)
- `3.0 - 5.0`: Strong association (highly recommend)
- `1.5 - 3.0`: Moderate association (recommend)
- `1.2 - 1.5`: Weak but valid association
- `< 1.2`: Too weak (ignore)

## Best Practices

1. **Run mining periodically** (daily or weekly)
2. **Use appropriate thresholds** for your data scale
3. **Monitor top relations** for business sense
4. **Combine with other signals** (popularity, ratings)
5. **A/B test recommendations** to validate effectiveness
6. **Archive old relations** if needed
7. **Log mining runs** for debugging

## Integration with Recommendation API

```typescript
// In your recommendation service
async getRecommendations(categoryId: string) {
  // Get related categories sorted by lift
  const relations = await prisma.categoryRelation.findMany({
    where: { sourceCategoryId: categoryId },
    orderBy: { lift: 'desc' },
    take: 5
  })

  // Get products from related categories
  const products = await getProductsFromCategories(
    relations.map(r => r.targetCategoryId)
  )

  return products
}
```
