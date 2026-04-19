# Rule-Based User Activity Recommendation System

## Overview

This system implements a three-tier rule-based recommendation engine that adapts to user behavior and purchase history. The system analyzes user activity logs to determine the best recommendation strategy.

## Three-Tier Recommendation Rules

### Rule 1: New Users (No Activity)

**Condition**: User has no VIEW_PRODUCT activity  
**Strategy**: Recommend Most Viewed Products  
**Logic**: Returns products with the highest number of VIEW_PRODUCT activities across all users

```typescript
// Example
User: New user with no activity
Result: Products that have been viewed most frequently by all users
Recommendation Type: 'most_viewed'
```

**Implementation**:

- Queries `UserActivityLog` grouped by `productId`
- Counts VIEW_PRODUCT activities
- Returns top N products by view count
- Filters out deleted/unpublished products

**Scoring**:

```
Score = Total VIEW_PRODUCT count for the product
```

### Rule 2: Browsers (Has Views, No Purchases)

**Condition**: User has VIEW_PRODUCT activity but no CREATE_ORDER activity  
**Strategy**: Recommend Products in Same Categories  
**Logic**: Returns products from categories the user has already viewed, excluding already viewed products

```typescript
// Example
User: Viewed products in categories [Laptops, Monitors]
Result: Other laptops and monitors not yet viewed
Recommendation Type: 'same_category'
```

**Implementation**:

- Collects categories from user's VIEW_PRODUCT activities
- Counts views per category to prioritize
- Finds products in those categories (excluding viewed ones)
- Scores based on category preference + product popularity

**Scoring**:

```
Score = (User's category view count × 10) + (Product's total view count)
```

**Example Calculation**:

- User viewed "Laptops" 5 times
- Product A is a laptop with 20 total views
- Score = (5 × 10) + 20 = 70

### Rule 3: Buyers (Has Purchases)

**Condition**: User has CREATE_ORDER activity  
**Strategy**: Recommend Related Category Products  
**Logic**: Uses the most recent purchases to find related categories via `CategoryRelation` table, then recommends products from those related categories

```typescript
// Example
User: Recently purchased a CPU (computers.components.cpu)
Related Categories via CategoryRelation:
  - Motherboard (weight: 10)
  - Cooler (weight: 9)
Result: Motherboards and coolers not yet purchased
Recommendation Type: 'related_category'
```

**Implementation**:

- Gets last 5 CREATE_ORDER activities
- Extracts categories from ordered products
- Queries `CategoryRelation` for related categories
- Aggregates weights for target categories
- Finds products in related categories (excluding purchased ones)
- Scores based on category relation weight + product popularity

**Scoring**:

```
Score = (CategoryRelation weight × 100) + (Product's total view count)
```

**Example Calculation**:

- User bought CPU
- CPU → Motherboard relation weight: 10
- Product B is a motherboard with 15 total views
- Score = (10 × 100) + 15 = 1015

## Fallback Chain

If a rule cannot generate recommendations, the system falls back to the next available strategy:

```
Rule 3 (Buyers) → Rule 2 (Browsers) → Rule 1 (New Users) → Popular Products
```

### Fallback: Popular Products

Used when no other strategy can generate recommendations (e.g., no category relations defined)

**Logic**: Returns products sorted by order count

**Scoring**:

```
Score = Total number of orders for the product
```

## API Usage

### Endpoint

```
GET /api/recommend/:userId?limit=20
```

### Request

```bash
curl -X GET "http://localhost:3000/api/recommend/user-123?limit=20"
```

### Response

```json
{
  "data": [
    {
      "id": "product-1",
      "name": "Gaming Laptop",
      "description": "High performance gaming laptop",
      "basePrice": 1500,
      "virtualPrice": 1200,
      "images": ["image1.jpg"],
      "categoryId": "cat-1",
      "brandId": "brand-1",
      "score": 1050,
      "recommendationType": "related_category",
      "brand": {
        "id": "brand-1",
        "name": "ASUS",
        "logo": "asus-logo.png"
      },
      "category": {
        "id": "cat-1",
        "name": "Laptops"
      }
    }
  ],
  "total": 20,
  "message": "Get recommendations successfully"
}
```

## Recommendation Type Values

| Type               | Description                        | When Used                              |
| ------------------ | ---------------------------------- | -------------------------------------- |
| `most_viewed`      | Products viewed most by all users  | New users with no activity             |
| `same_category`    | Products in categories user viewed | Users who viewed but haven't purchased |
| `related_category` | Products from related categories   | Users who have purchased items         |
| `popular`          | Products with most orders          | Fallback when other strategies fail    |

## Testing Scenarios

### Scenario 1: New User

```sql
-- User has no activity
SELECT * FROM "UserActivityLog" WHERE "userId" = 'user-1';
-- Result: 0 rows

-- Expected: Most viewed products across platform
GET /api/recommend/user-1?limit=10
-- Response: recommendationType: 'most_viewed'
```

### Scenario 2: Browser

```sql
-- User has viewed products
INSERT INTO "UserActivityLog" ("userId", "productId", "activityType")
VALUES
  ('user-2', 'product-cpu-1', 'VIEW_PRODUCT'),
  ('user-2', 'product-cpu-2', 'VIEW_PRODUCT'),
  ('user-2', 'product-gpu-1', 'VIEW_PRODUCT');

-- Expected: More CPUs and GPUs
GET /api/recommend/user-2?limit=10
-- Response: recommendationType: 'same_category'
```

### Scenario 3: Buyer

```sql
-- User has purchased
INSERT INTO "UserActivityLog" ("userId", "productId", "orderId", "activityType")
VALUES
  ('user-3', 'product-cpu-1', 'order-1', 'CREATE_ORDER');

-- Product is in category "computers.components.cpu"
-- CategoryRelation shows: CPU → Motherboard (weight: 10)

-- Expected: Motherboards and related components
GET /api/recommend/user-3?limit=10
-- Response: recommendationType: 'related_category'
```

## Integration with Existing System

### 1. Ensure UserActivityLog is Populated

```typescript
// In product view endpoint
await prisma.userActivityLog.create({
  data: {
    userId: user.id,
    productId: product.id,
    activityType: 'VIEW_PRODUCT'
  }
})

// In order creation
await prisma.userActivityLog.create({
  data: {
    userId: user.id,
    productId: product.id,
    orderId: order.id,
    activityType: 'CREATE_ORDER'
  }
})
```

### 2. Seed CategoryRelation Table

```bash
npx ts-node initialScript/category/seed-category-relations.ts
```

### 3. Monitor Recommendations

```sql
-- Check recommendation distribution
SELECT
  "recommendationType",
  COUNT(*) as count
FROM (
  -- This would be from your API logs
  SELECT * FROM recommendation_logs
)
GROUP BY "recommendationType";
```

## Performance Considerations

### Indexing

Required indexes (already in schema):

```prisma
@@index([userId])
@@index([productId])
@@index([activityType, createdAt])
```

### Optimization Tips

1. **Limit Activity History**: Only fetch last 200 activities

   ```typescript
   await this.userActivityRepo.findByUserId(userId, 200)
   ```

2. **Candidate Pool Limits**:
   - Most viewed: 2× limit
   - Same category: 3× limit
   - Related category: 3× limit

3. **Category Relation Limit**: Max 20 relations per query

4. **Caching**: Consider caching recommendations for:
   - New users (most viewed products): 1 hour
   - Active users: 10-15 minutes

### Caching Strategy Example

```typescript
// Pseudo-code
const cacheKey = `recommendations:${userId}`
const cached = await redis.get(cacheKey)

if (cached) {
  return JSON.parse(cached)
}

const recommendations = await getRecommendations(userId, limit)
await redis.setex(cacheKey, 900, JSON.stringify(recommendations)) // 15 min cache

return recommendations
```

## Monitoring & Analytics

### Metrics to Track

1. **Recommendation Distribution**
   - % of users getting each recommendation type
   - Helps understand user base composition

2. **Click-Through Rate (CTR)**
   - Track which recommendations users click on
   - Compare CTR across recommendation types

3. **Conversion Rate**
   - Track purchases from recommendations
   - Calculate ROI per recommendation type

4. **Category Relation Performance**
   - Which category relations lead to most conversions
   - Helps optimize CategoryRelation weights

### Example Analytics Query

```sql
-- Recommendation effectiveness
SELECT
  cr."relationType",
  AVG(cr."weight") as avg_weight,
  COUNT(DISTINCT o."id") as order_count
FROM "CategoryRelation" cr
LEFT JOIN "Product" p ON p."categoryId" = cr."targetCategoryId"
LEFT JOIN "Order" o ON o.products @> ARRAY[p.id]::text[]
GROUP BY cr."relationType"
ORDER BY order_count DESC;
```

## Advantages Over Content-Based Filtering

| Aspect             | Rule-Based                    | Content-Based                    |
| ------------------ | ----------------------------- | -------------------------------- |
| **Simplicity**     | Clear, understandable rules   | Complex similarity calculations  |
| **Performance**    | Fast queries with indexes     | Requires scoring all candidates  |
| **Explainability** | Easy to explain to users      | "Black box" recommendations      |
| **Maintenance**    | Simple to debug and adjust    | Requires tuning multiple weights |
| **Cold Start**     | Handles well with most_viewed | Struggles without user history   |

## Future Enhancements

1. **Hybrid Approach**: Combine rule-based with collaborative filtering
2. **A/B Testing**: Test different rule configurations
3. **Time-Based Rules**: Consider time of day, season
4. **Personalized Weights**: Adjust CategoryRelation weights per user
5. **Cross-Sell Optimization**: Track and optimize cross-sell success rates
6. **Machine Learning**: Use ML to optimize rule thresholds and weights

## Troubleshooting

### Issue: All recommendations are 'most_viewed'

**Cause**: CategoryRelation table not seeded or no matching originalName
**Solution**:

```bash
npx ts-node initialScript/category/seed-category-relations.ts
```

### Issue: No 'related_category' recommendations

**Cause**: Missing CategoryRelation entries
**Solution**: Check and add relations for your product categories

### Issue: Low recommendation diversity

**Cause**: Too few category relations or low limit
**Solution**:

- Increase recommendation limit
- Add more CategoryRelation entries
- Adjust candidate pool multipliers

---

**Related Documentation**:

- [Category Relation System](./RULE_BASED_RECOMMENDATION.md)
- [Integration Guide](./RECOMMENDATION_INTEGRATION_GUIDE.md)
