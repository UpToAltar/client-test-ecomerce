# Quick Start Guide - Recommendation API

## Setup

The recommendation feature is already integrated into the application. No additional setup is required beyond having the application running.

## API Usage

### Basic Request

```bash
# Get recommendations for a user
curl http://localhost:3000/recommend/{userId}
```

### With Limit

```bash
# Get 10 recommendations
curl http://localhost:3000/recommend/{userId}?limit=10
```

## Testing the API

### 1. Using cURL

```bash
# Example with a real user ID
curl http://localhost:3000/recommend/123e4567-e89b-12d3-a456-426614174000?limit=20

# Response will be:
# {
#   "data": [...products...],
#   "total": 20,
#   "message": "Get recommendations successfully"
# }
```

### 2. Using Postman

1. Create a new GET request
2. URL: `http://localhost:3000/recommend/{userId}`
3. Add query parameter: `limit` = `20`
4. Send request

### 3. Using JavaScript/TypeScript

```typescript
// Fetch recommendations
async function getRecommendations(userId: string, limit = 20) {
  try {
    const response = await fetch(`http://localhost:3000/recommend/${userId}?limit=${limit}`)

    if (!response.ok) {
      throw new Error('Failed to fetch recommendations')
    }

    const result = await response.json()
    return result.data // Array of recommended products
  } catch (error) {
    console.error('Error fetching recommendations:', error)
    return []
  }
}

// Usage
const recommendations = await getRecommendations('user-123', 10)
console.log('Recommended products:', recommendations)
```

### 4. Using React

```tsx
import React, { useEffect, useState } from 'react'

interface Product {
  id: string
  name: string
  description: string
  basePrice: number
  virtualPrice: number
  images: string[]
  brand: {
    name: string
    logo: string
  }
  category: {
    name: string
  } | null
  score: number
}

function RecommendationsWidget({ userId }: { userId: string }) {
  const [recommendations, setRecommendations] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchRecommendations() {
      try {
        const response = await fetch(`/recommend/${userId}?limit=10`)
        const result = await response.json()
        setRecommendations(result.data)
      } catch (error) {
        console.error('Failed to fetch recommendations:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchRecommendations()
  }, [userId])

  if (loading) return <div>Loading recommendations...</div>

  return (
    <div className='recommendations'>
      <h2>Recommended for You</h2>
      <div className='product-grid'>
        {recommendations.map((product) => (
          <div key={product.id} className='product-card'>
            <img src={product.images[0]} alt={product.name} />
            <h3>{product.name}</h3>
            <p>{product.brand.name}</p>
            <p className='price'>${product.basePrice}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
```

## How to Improve Recommendations

The recommendation quality improves as users interact with products:

1. **View Products**: Each product view is tracked
2. **Add to Cart**: Higher weight than viewing
3. **Create Orders**: Highest weight - strongly influences future recommendations
4. **Remove from Cart**: Negative signal - reduces similar recommendations

## Response Format

```json
{
  "data": [
    {
      "id": "product-uuid",
      "name": "Product Name",
      "description": "Product description",
      "basePrice": 99.99,
      "virtualPrice": 119.99,
      "images": ["url1", "url2"],
      "categoryId": "category-uuid",
      "brandId": "brand-uuid",
      "score": 0.85,
      "brand": {
        "id": "brand-uuid",
        "name": "Brand Name",
        "logo": "logo-url"
      },
      "category": {
        "id": "category-uuid",
        "name": "Category Name"
      }
    }
  ],
  "total": 10,
  "message": "Get recommendations successfully"
}
```

## Query Parameters

| Parameter | Type   | Required | Default | Max | Description                         |
| --------- | ------ | -------- | ------- | --- | ----------------------------------- |
| limit     | number | No       | 20      | 100 | Number of recommendations to return |

## Path Parameters

| Parameter | Type   | Required | Description                                 |
| --------- | ------ | -------- | ------------------------------------------- |
| userId    | string | Yes      | UUID of the user to get recommendations for |

## Status Codes

- `200 OK`: Recommendations retrieved successfully
- `400 Bad Request`: Invalid parameters (e.g., limit > 100)
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

## Performance Tips

1. **Caching**: Consider caching recommendations for a short period (e.g., 5-10 minutes)
2. **Pagination**: Use the `limit` parameter to control response size
3. **Background Updates**: Refresh recommendations in the background while user browses
4. **Lazy Loading**: Load recommendations when they become visible on the page

## Example Integration Scenarios

### E-commerce Homepage

```typescript
// Show top 8 recommendations on homepage
const homeRecommendations = await getRecommendations(userId, 8)
```

### Product Detail Page

```typescript
// Show "You might also like" section
const relatedRecommendations = await getRecommendations(userId, 4)
```

### Shopping Cart

```typescript
// Show "Complete your purchase" recommendations
const cartRecommendations = await getRecommendations(userId, 6)
```

### User Profile Page

```typescript
// Show "Recommended for you" section
const profileRecommendations = await getRecommendations(userId, 12)
```

## Troubleshooting

### Empty Recommendations

- Check if user has any activity history
- Verify products exist in database
- Check if products are published (publishedAt not null and <= now)

### Low Quality Recommendations

- User needs more activity history
- Ensure user activities are being logged correctly
- Check if activity weights need adjustment

### Slow Response

- Reduce limit parameter
- Consider implementing caching
- Check database indexes on product table

## Need Help?

Refer to the main [README.md](./README.md) for detailed algorithm documentation and configuration options.
