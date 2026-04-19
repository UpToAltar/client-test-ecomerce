# Rule-Based Recommendation System

## Overview

This system implements a rule-based recommendation engine that suggests related products based on category relationships. The system learns from user behavior (ADD_TO_CART and CREATE_ORDER activities) to dynamically adjust recommendation weights.

## Database Schema

### CategoryRelation Model

```prisma
model CategoryRelation {
  id                  String       @id @default(uuid())
  sourceCategoryId    String       // Source category
  targetCategoryId    String       // Target category
  relationType        RelationType // Type of relationship
  weight              Float        // Current weight (dynamic)
  baseWeight          Float        // Original weight (static baseline)
  description         String?      // Human-readable description

  // Metrics for tracking
  addToCartCount      Int          // Times this relation occurred in ADD_TO_CART
  createOrderCount    Int          // Times this relation occurred in CREATE_ORDER
  lastWeightUpdate    DateTime?    // Last time weight was updated

  createdAt           DateTime
  updatedAt           DateTime
}
```

### Relation Types

- **COMPATIBLE**: Items that work together (e.g., CPU + Motherboard)
- **ACCESSORY**: Complementary accessories (e.g., Laptop + Mouse)
- **CONSUMABLE**: Consumable items (e.g., Printer + Ink)
- **SUBSTITUTE**: Alternative products (for future use)

## How It Works

### 1. Initial Setup

The system starts with predefined category relationships and base weights from `seed-category-relations.ts`.

### 2. Dynamic Weight Adjustment

Weights are automatically updated based on user activity:

| Activity Type | Weight Increase | Max Weight |
| ------------- | --------------- | ---------- |
| ADD_TO_CART   | +0.5            | 20         |
| CREATE_ORDER  | +1.0            | 20         |

### 3. Weight Decay

To prevent stale relationships from dominating, weights decay over time:

- **Decay Factor**: 0.95 (5% reduction)
- **Decay Interval**: 30 days
- Weights never fall below their `baseWeight`

### 4. Recommendation Generation

When a user has items in their cart, the system:

1. Identifies all categories in the cart
2. Finds all related categories with their weights
3. Aggregates weights for each target category
4. Suggests products from highest-weighted categories

## Usage

### 1. Seed Initial Data

```bash
npx ts-node initialScript/category/seed-category-relations.ts
```

### 2. Process User Activity

```typescript
import { processActivityForRecommendation } from '@/shared/services/recommendation.service'

// After logging ADD_TO_CART or CREATE_ORDER activity
await processActivityForRecommendation(activityLogId)
```

### 3. Get Recommendations for User

```typescript
import { getRecommendedProductsForUser } from '@/shared/services/recommendation.service'

// Get recommended products based on user's cart
const recommendations = await getRecommendedProductsForUser(userId, 10)
```

### 4. Get Related Categories

```typescript
import { getRecommendedCategories } from '@/shared/services/recommendation.service'

// Get recommended categories for a specific category
const relatedCategories = await getRecommendedCategories(categoryId, 10)
```

### 5. Apply Weight Decay (Cron Job)

```typescript
import { applyWeightDecay } from '@/shared/services/recommendation.service'

// Run monthly via cron job
await applyWeightDecay()
```

## Integration with Cart/Order Flow

### Cart Service Integration

```typescript
// In your cart service after adding item
async addToCart(userId: string, skuId: string, quantity: number) {
  // ... existing cart logic ...

  // Log activity
  const activityLog = await prisma.userActivityLog.create({
    data: {
      userId,
      skuId,
      productId: sku.productId,
      activityType: 'ADD_TO_CART',
    },
  });

  // Update recommendation weights
  await processActivityForRecommendation(activityLog.id);
}
```

### Order Service Integration

```typescript
// In your order service after order creation
async createOrder(userId: string, orderData: any) {
  // ... existing order logic ...

  // Log activity for each product in order
  for (const item of orderData.items) {
    const activityLog = await prisma.userActivityLog.create({
      data: {
        userId,
        productId: item.productId,
        skuId: item.skuId,
        orderId: order.id,
        activityType: 'CREATE_ORDER',
      },
    });

    await processActivityForRecommendation(activityLog.id);
  }
}
```

## API Endpoint Example

```typescript
// GET /recommendations/for-user
@Get('for-user')
async getRecommendations(
  @CurrentUser() user: User,
  @Query('limit') limit: number = 10,
) {
  return await getRecommendedProductsForUser(user.id, limit);
}

// GET /recommendations/related-categories/:categoryId
@Get('related-categories/:categoryId')
async getRelatedCategories(
  @Param('categoryId') categoryId: string,
  @Query('limit') limit: number = 10,
) {
  return await getRecommendedCategories(categoryId, limit);
}
```

## Configuration

Edit `src/shared/services/recommendation.service.ts` to adjust:

### Weight Update Config

```typescript
const WEIGHT_UPDATE_CONFIG = {
  ADD_TO_CART: {
    increment: 0.5, // Adjust weight increase per ADD_TO_CART
    maxWeight: 20 // Adjust maximum weight
  },
  CREATE_ORDER: {
    increment: 1.0, // Adjust weight increase per CREATE_ORDER
    maxWeight: 20 // Adjust maximum weight
  }
}
```

### Decay Config

```typescript
const DECAY_CONFIG = {
  enabled: true,
  decayFactor: 0.95, // Adjust decay rate
  decayIntervalDays: 30 // Adjust decay frequency
}
```

## Monitoring & Analytics

### Check Relation Statistics

```sql
-- Most active relations
SELECT
  sc.name as source_category,
  tc.name as target_category,
  cr.relationType,
  cr.weight,
  cr.baseWeight,
  cr.addToCartCount,
  cr.createOrderCount
FROM "CategoryRelation" cr
JOIN "Category" sc ON sc.id = cr.sourceCategoryId
JOIN "Category" tc ON tc.id = cr.targetCategoryId
ORDER BY cr.weight DESC
LIMIT 20;
```

### View Weight Changes

```sql
-- Relations with highest weight increases
SELECT
  sc.name as source_category,
  tc.name as target_category,
  cr.baseWeight,
  cr.weight,
  (cr.weight - cr.baseWeight) as weight_increase,
  cr.lastWeightUpdate
FROM "CategoryRelation" cr
JOIN "Category" sc ON sc.id = cr.sourceCategoryId
JOIN "Category" tc ON tc.id = cr.targetCategoryId
WHERE cr.weight > cr.baseWeight
ORDER BY weight_increase DESC
LIMIT 20;
```

## Future Enhancements

1. **Personalized Weights**: Store user-specific weights for more personalized recommendations
2. **Time-based Patterns**: Adjust weights based on time of day/season
3. **Collaborative Filtering**: Combine rule-based with collaborative filtering
4. **A/B Testing**: Test different weight configurations
5. **Machine Learning**: Train models to optimize weight adjustments
6. **Cross-category Discovery**: Suggest unexpected but useful combinations

## Notes

- The system requires `originalName` field in Category model to match CSV data
- Weights are capped at `maxWeight` to prevent overweighting
- Base weights serve as the floor during decay
- Relations are bidirectional when appropriate (e.g., CPU ↔ Motherboard)
