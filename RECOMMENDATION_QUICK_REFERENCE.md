# Quick Reference: Rule-Based Recommendation System

## System Overview

Three-tier recommendation strategy based on user activity:

```
📊 User Activity Analysis
    ↓
┌─────────────────────────────────────────┐
│ Rule 1: New User (No Views)            │
│ → Recommend: Most Viewed Products       │
│ → Type: 'most_viewed'                   │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ Rule 2: Browser (Views, No Purchases)  │
│ → Recommend: Same Category Products     │
│ → Type: 'same_category'                 │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ Rule 3: Buyer (Has Purchases)          │
│ → Recommend: Related Category Products  │
│ → Type: 'related_category'              │
└─────────────────────────────────────────┘
```

## API Endpoint

```
GET /api/recommend/:userId?limit=20
```

## Response Format

```json
{
  "data": [
    {
      "id": "string",
      "name": "string",
      "description": "string",
      "basePrice": number,
      "virtualPrice": number,
      "images": ["string"],
      "categoryId": "string | null",
      "brandId": "string",
      "score": number,
      "recommendationType": "most_viewed" | "same_category" | "related_category" | "popular",
      "brand": { "id": "string", "name": "string", "logo": "string" },
      "category": { "id": "string", "name": "string" } | null
    }
  ],
  "total": number,
  "message": "string"
}
```

## Scoring Formulas

### Rule 1: Most Viewed

```
Score = Total VIEW_PRODUCT count
```

### Rule 2: Same Category

```
Score = (User's category view count × 10) + Product's total views
```

### Rule 3: Related Category

```
Score = (CategoryRelation weight × 100) + Product's total views
```

## Setup Checklist

- [x] 1. Database migration applied (`CategoryRelation` model)
- [x] 2. Recommendation service updated with 3-tier logic
- [ ] 3. Seed CategoryRelation data
  ```bash
  npx ts-node initialScript/category/seed-category-relations.ts
  ```
- [ ] 4. Ensure UserActivityLog is populated
  - VIEW_PRODUCT: When user views product
  - CREATE_ORDER: When user creates order
- [ ] 5. Test with different user scenarios

## Testing Commands

```bash
# Test Rule 1: New user (no activity)
curl -X GET "http://localhost:3000/api/recommend/new-user-id?limit=10"

# Test Rule 2: User with views
# First create some VIEW_PRODUCT activities, then:
curl -X GET "http://localhost:3000/api/recommend/browser-user-id?limit=10"

# Test Rule 3: User with purchases
# First create some CREATE_ORDER activities, then:
curl -X GET "http://localhost:3000/api/recommend/buyer-user-id?limit=10"
```

## Quick Verification Queries

```sql
-- Check user's activity
SELECT "activityType", COUNT(*)
FROM "UserActivityLog"
WHERE "userId" = 'user-id'
GROUP BY "activityType";

-- Check CategoryRelation status
SELECT COUNT(*) FROM "CategoryRelation";

-- Check most viewed products
SELECT p.name, COUNT(*) as views
FROM "UserActivityLog" ual
JOIN "Product" p ON p.id = ual."productId"
WHERE ual."activityType" = 'VIEW_PRODUCT'
GROUP BY p.id, p.name
ORDER BY views DESC
LIMIT 10;
```

## Common Issues & Solutions

| Issue                                 | Solution                                 |
| ------------------------------------- | ---------------------------------------- |
| All recommendations are 'most_viewed' | Seed CategoryRelation table              |
| Empty recommendations                 | Check UserActivityLog is being populated |
| Same products repeated                | Increase limit or add more products      |
| No 'related_category'                 | Verify CategoryRelation has data         |

## Performance Tips

1. **Caching**: Cache recommendations for 10-15 minutes
2. **Indexing**: Ensure indexes on `UserActivityLog` (userId, productId, activityType)
3. **Limits**: Don't query more than needed (default: 20)

## Files Modified

- ✅ `prisma/schema.prisma` - Added CategoryRelation model
- ✅ `src/routes/recommendation/recommendation.service.ts` - 3-tier logic
- ✅ `src/routes/recommendation/recommendation.dto.ts` - Added recommendationType
- ✅ `src/routes/recommendation/recommendation.controller.ts` - Cleaned up
- ✅ `initialScript/category/seed-category-relations.ts` - Seed script
- ✅ `src/cronjobs/recommendation-weight-decay.cronjob.ts` - Weight decay cron

## Documentation

- 📖 [Full Documentation](./RULE_BASED_USER_ACTIVITY_RECOMMENDATION.md)
- 📖 [Category Relations Guide](./RULE_BASED_RECOMMENDATION.md)
- 📖 [Integration Guide](./RECOMMENDATION_INTEGRATION_GUIDE.md)

## Next Steps

1. Run seed script
2. Test each rule scenario
3. Monitor recommendation types in production
4. Adjust weights based on conversion rates
5. Consider A/B testing different strategies

---

**Branch**: `feat/rule-base-recommend`  
**Migration**: `20251213034211_add_category_relation_for_recommendation`
