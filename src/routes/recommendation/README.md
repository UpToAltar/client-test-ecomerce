# Content-Based Recommendation System

## Overview

This is a complete content-based recommendation system that provides personalized product recommendations to users based on their activity history. The system uses the `UserActivityLog` table to track user interactions and generates recommendations using a weighted scoring algorithm.

## API Endpoint

### Get Recommendations

**Endpoint:** `GET /recommend/:userId`

**Parameters:**

- `userId` (path parameter): The ID of the user to get recommendations for
- `limit` (query parameter, optional): Maximum number of recommendations to return (default: 20, max: 100)

**Example Request:**

```bash
GET /recommend/123e4567-e89b-12d3-a456-426614174000?limit=10
```

**Example Response:**

```json
{
  "data": [
    {
      "id": "prod-123",
      "name": "Gaming Laptop",
      "description": "High-performance gaming laptop",
      "basePrice": 1299.99,
      "virtualPrice": 1499.99,
      "images": ["image1.jpg", "image2.jpg"],
      "categoryId": "cat-456",
      "brandId": "brand-789",
      "score": 0.85,
      "brand": {
        "id": "brand-789",
        "name": "Dell",
        "logo": "dell-logo.png"
      },
      "category": {
        "id": "cat-456",
        "name": "Electronics"
      }
    }
  ],
  "total": 10,
  "message": "Get recommendations successfully"
}
```

## How It Works

### 1. User Profile Building

The system builds a user profile based on their activity history:

- **Category Preferences**: Tracks which product categories the user interacts with
- **Brand Preferences**: Identifies preferred brands
- **Price Range**: Determines the user's typical spending range
- **Recent Activity**: Considers recent interactions for recency boost

### 2. Activity Weighting

Different types of activities have different importance weights:

| Activity Type    | Weight |
| ---------------- | ------ |
| VIEW_PRODUCT     | 1      |
| ADD_TO_CART      | 3      |
| CREATE_ORDER     | 5      |
| REMOVE_FROM_CART | -1     |

### 3. Content-Based Scoring

Each candidate product is scored based on similarity to the user's profile:

| Feature         | Weight | Description                                |
| --------------- | ------ | ------------------------------------------ |
| Category        | 40%    | Match with user's preferred categories     |
| Brand           | 30%    | Match with user's preferred brands         |
| Price Range     | 20%    | Similarity to user's typical price range   |
| Recent Activity | 10%    | Boost for products similar to recent views |

### 4. Fallback for New Users

For users without activity history, the system returns popular products based on order count.

## Algorithm Details

### Content-Based Filtering

The recommendation algorithm uses content-based filtering, which means it recommends products similar to those the user has interacted with before. The similarity is calculated based on:

1. **Category Similarity**: Products in the same category as previously viewed/purchased items get higher scores
2. **Brand Affinity**: Products from brands the user has shown interest in
3. **Price Compatibility**: Products within the user's typical price range
4. **Recency Boost**: Recent interactions are given slightly more weight

### Scoring Formula

For each candidate product, the final score is calculated as:

```
score = (category_match * 0.4) + (brand_match * 0.3) + (price_similarity * 0.2) + (recency_boost * 0.1)
```

Where:

- `category_match`: Normalized score based on user's category preferences
- `brand_match`: Normalized score based on user's brand preferences
- `price_similarity`: 1 - (|product_price - avg_user_price| / avg_user_price)
- `recency_boost`: Binary boost if product shares features with recent interactions

## Implementation Details

### Files Structure

```
src/routes/recommendation/
├── recommendation.controller.ts  # API endpoint controller
├── recommendation.service.ts     # Core recommendation logic
├── recommendation.dto.ts         # Request/Response DTOs
└── recommendation.module.ts      # NestJS module definition
```

### Dependencies

- `PrismaService`: Database access
- `UserActivityRepository`: User activity data retrieval
- Activity types from `@prisma/client`

### Performance Considerations

- Candidate pool is limited to 500 products for performance
- User activity history is limited to last 200 interactions
- Results are not cached (can be added for optimization)
- Excludes products the user has already interacted with

## Usage Examples

### Get 20 recommendations (default)

```bash
curl http://localhost:3000/recommend/user-id-123
```

### Get 50 recommendations

```bash
curl http://localhost:3000/recommend/user-id-123?limit=50
```

### Integration in Frontend

```typescript
async function getRecommendations(userId: string, limit = 20) {
  const response = await fetch(`/recommend/${userId}?limit=${limit}`)
  const data = await response.json()
  return data.data // Array of recommended products
}
```

## Future Enhancements

1. **Collaborative Filtering**: Add user-user similarity for better recommendations
2. **Hybrid Approach**: Combine content-based and collaborative filtering
3. **Real-time Updates**: Update recommendations as user browses
4. **A/B Testing**: Test different weight configurations
5. **Caching**: Cache recommendations for better performance
6. **Diversity**: Ensure recommendation diversity across categories
7. **Time Decay**: Apply time decay to older interactions
8. **Contextual Recommendations**: Consider time of day, season, etc.

## Monitoring & Metrics

Consider tracking:

- Click-through rate (CTR) on recommendations
- Conversion rate from recommendations
- Average recommendation score
- Coverage (% of users getting personalized recommendations)
- Diversity of recommendations
