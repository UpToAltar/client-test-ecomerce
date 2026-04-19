# Integration Guide: Rule-Based Recommendation System

## Quick Integration Steps

### 1. Import the Service

```typescript
import { processActivityForRecommendation } from '@/shared/services/recommendation.service'
```

### 2. Integrate with Cart Service

#### Location: `src/routes/cart/cart.service.ts`

Add after cart item is created:

```typescript
// Example: After adding item to cart
async addToCart(userId: string, skuId: string, quantity: number) {
  // ... your existing cart logic ...

  const sku = await this.prisma.sKU.findUnique({
    where: { id: skuId },
    include: { product: true },
  });

  // Create cart item
  const cartItem = await this.prisma.cartItem.create({
    data: {
      userId,
      skuId,
      quantity,
    },
  });

  // 🎯 ADD THIS: Log activity for recommendation
  const activityLog = await this.prisma.userActivityLog.create({
    data: {
      userId,
      skuId,
      productId: sku.productId,
      activityType: 'ADD_TO_CART',
    },
  });

  // 🎯 ADD THIS: Update recommendation weights
  await processActivityForRecommendation(activityLog.id);

  return cartItem;
}
```

### 3. Integrate with Order Service

#### Location: `src/routes/order/order.service.ts`

Add after order is created:

```typescript
// Example: After creating order
async createOrder(userId: string, createOrderDto: CreateOrderDto) {
  // ... your existing order creation logic ...

  const order = await this.prisma.order.create({
    data: {
      // ... your order data ...
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  // 🎯 ADD THIS: Log activity for each product in order
  for (const item of order.items) {
    const activityLog = await this.prisma.userActivityLog.create({
      data: {
        userId,
        productId: item.product.id,
        skuId: item.skuId,
        orderId: order.id,
        activityType: 'CREATE_ORDER',
      },
    });

    // 🎯 ADD THIS: Update recommendation weights
    await processActivityForRecommendation(activityLog.id);
  }

  return order;
}
```

### 4. Add Recommendation Endpoints

If the recommendation module doesn't have these endpoints, add them:

```typescript
// GET /api/recommendations/for-user?userId={userId}&limit=10
// Returns recommended products based on user's cart

// GET /api/recommendations/related-categories/:categoryId?limit=10
// Returns related categories for a given category

// GET /api/recommendations/stats/:categoryId
// Returns statistics about a category's relationships

// GET /api/recommendations/top-relations?limit=20
// Returns top performing category relations
```

### 5. Enable Cron Job for Weight Decay

#### Update `src/app.module.ts`:

```typescript
import { ScheduleModule } from '@nestjs/schedule'
import { RecommendationWeightDecayCron } from './cronjobs/recommendation-weight-decay.cronjob'

@Module({
  imports: [
    // ... other imports ...
    ScheduleModule.forRoot() // Add this if not already present
  ],
  providers: [
    // ... other providers ...
    RecommendationWeightDecayCron // Add this
  ]
})
export class AppModule {}
```

## Testing the Integration

### 1. Seed Initial Data

```bash
npx ts-node initialScript/category/seed-category-relations.ts
```

### 2. Test Cart Addition

```bash
# Add an item to cart (e.g., CPU)
curl -X POST http://localhost:3000/api/cart \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"skuId": "cpu-sku-id", "quantity": 1}'

# Add another related item (e.g., Motherboard)
curl -X POST http://localhost:3000/api/cart \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"skuId": "motherboard-sku-id", "quantity": 1}'
```

### 3. Check Recommendations

```bash
# Get recommendations for user
curl -X GET "http://localhost:3000/api/recommendations/for-user?userId={userId}" \
  -H "Authorization: Bearer {token}"
```

### 4. Verify Weight Updates

```sql
-- Check if weights are being updated
SELECT
  sc.name as source_category,
  tc.name as target_category,
  cr.relationType,
  cr.baseWeight,
  cr.weight,
  cr.addToCartCount,
  cr.createOrderCount,
  cr.lastWeightUpdate
FROM "CategoryRelation" cr
JOIN "Category" sc ON sc.id = cr.sourceCategoryId
JOIN "Category" tc ON tc.id = cr.targetCategoryId
WHERE cr.addToCartCount > 0 OR cr.createOrderCount > 0
ORDER BY cr.weight DESC;
```

## Troubleshooting

### Issue: No recommendations appearing

**Solution**: Check that:

1. Category relations are seeded
2. Categories have `originalName` matching the CSV data
3. Products have `categoryId` set
4. User has items in cart

### Issue: Weights not updating

**Solution**: Verify:

1. UserActivityLog entries are created
2. `processActivityForRecommendation` is called
3. Products in cart have different categories
4. Database connection is working

### Issue: Categories not found during seeding

**Solution**:

1. Ensure categories have `originalName` field populated
2. Run category name migration if needed:
   ```bash
   npx ts-node initialScript/category/migrate-original-name.ts
   ```

## Performance Considerations

1. **Batch Processing**: For bulk operations, consider batching weight updates
2. **Caching**: Cache recommendation results for frequently accessed data
3. **Async Processing**: Use job queues for weight updates in high-traffic scenarios
4. **Indexing**: Ensure database indexes are created (handled by migration)

## Monitoring

Add logging to track:

- Weight update frequency
- Recommendation request latency
- Top recommended products
- Conversion rates on recommended items

## Configuration

Edit `src/shared/services/recommendation.service.ts` to adjust:

- Weight increment values
- Maximum weight caps
- Decay rates and intervals
- Recommendation limits

---

**Need Help?** Check the main documentation: [RULE_BASED_RECOMMENDATION.md](./RULE_BASED_RECOMMENDATION.md)
