# Synthetic User Activity Logs Seeding Guide

## Overview

Script này tạo synthetic `UserActivityLog` data (CREATE_ORDER events) để train Recommendation Engine sử dụng Association Rule Mining algorithm.

## Objective

Tạo dữ liệu với các relationship patterns được định nghĩa trước để đảm bảo algorithm có thể phát hiện:

- **High Lift** (> 1.2)
- **High Confidence** (85%)

## Ground Truth Rules

Script enforce 27 category relationships với **85% confidence probability**:

### Computer Components

- `computers.components.cpu` → `computers.components.motherboard` + `computers.components.cooler`
- `computers.components.motherboard` → `computers.components.cpu` + `computers.components.hdd`
- `computers.components.videocards` → `computers.components.power_supply`

### Desktop & Peripherals

- `computers.desktop` → `computers.peripherals.monitor` + `keyboard` + `mouse`
- `computers.notebook` → `accessories.bag` + `computers.peripherals.mouse`
- `computers.peripherals.printer` → `stationery.cartrige` + `stationery.paper`
- `computers.peripherals.joystick` → `computers.components.videocards`

### Construction Tools

- `construction.tools.drill` → `construction.tools.screw` + `apparel.glove`
- `construction.tools.welding` → `apparel.glove` + `construction.tools.generator`
- `construction.tools.painting` → `apparel.glove`

### Battery-Powered Devices

- `electronics.video.tv_remote` → `stationery.battery`
- `kids.toys` → `stationery.battery`
- `electronics.clocks` → `stationery.battery`
- `appliances.personal.scales` → `stationery.battery`

### Kitchen Appliances

- `appliances.kitchen.coffee_machine` → `appliances.kitchen.coffee_grinder`
- `appliances.kitchen.mixer` → `appliances.personal.scales`
- `appliances.kitchen.fryer` → `appliances.kitchen.toster`

### Other Categories

- `auto.accessories.player` → `electronics.audio.acoustic`
- `sport.bicycle` → `apparel.glove`

## How It Works

### 1. Category Mapping

- Tìm categories theo `originalName`
- Sử dụng **recursive descent** để lấy products từ category và **TẤT CẢ category con**
- Build mapping: `categoryName → {categoryId, products[]}`

### 2. Order Generation

Cho mỗi user (22,378 users):

- Tạo **1-5 orders** ngẫu nhiên
- Mỗi order:
  - Chọn ngẫu nhiên 1 rule từ 27 rules
  - Mua product từ `source_category`
  - **85% xác suất** mua thêm product từ `target_category` trong **CÙNG ORDER**
  - Có thể thêm 0-1 random products khác (30% chance)

### 3. Activity Log Creation

Tạo `UserActivityLog` entries với:

- `userId`: User thực hiện hành động
- `activityType`: `CREATE_ORDER`
- `productId`: Product được mua
- `orderId`: Link các products trong cùng 1 order

### 4. Order Structure

```typescript
Order {
  userId: "user-uuid"
  status: "DELIVERED"
  shopId: "admin-uuid"
  products: [product1, product2, ...] // Connected products
}

UserActivityLog {
  userId: "user-uuid"
  activityType: "CREATE_ORDER"
  productId: "product-uuid"
  orderId: "order-uuid" // Same orderId for products bought together
}
```

## Configuration

### Tunable Parameters

```typescript
const CONFIDENCE_PROBABILITY = 0.85 // 85% chance to buy target
const MIN_ORDERS_PER_USER = 1 // Min orders per user
const MAX_ORDERS_PER_USER = 5 // Max orders per user
```

### Expected Output

```
✅ Seeding complete!

📊 Statistics:
   👥 Users processed: 22,378
   📦 Orders created: ~67,000 (avg 3 orders/user)
   📝 Activity logs created: ~150,000
   🎯 Rules enforced: ~57,000 (85% of orders)
   📈 Enforcement rate: 85.00%
   📊 Avg logs per user: 6.7
```

## Usage

### Run Seeding

```bash
npm run seed:synthetic-activity-logs
```

### Check Results

```bash
# Check activity logs count
npm run studio

# Or query directly
SELECT COUNT(*) FROM "UserActivityLog" WHERE "activityType" = 'CREATE_ORDER';

# Check co-occurrence of categories in same orders
SELECT
  p1.category_id as source_cat,
  p2.category_id as target_cat,
  COUNT(*) as co_occurrence
FROM "UserActivityLog" l1
JOIN "UserActivityLog" l2 ON l1."orderId" = l2."orderId" AND l1.id != l2.id
JOIN "Product" p1 ON l1."productId" = p1.id
JOIN "Product" p2 ON l2."productId" = p2.id
GROUP BY source_cat, target_cat
ORDER BY co_occurrence DESC;
```

## Verify Mining Results

### Run Mining Algorithm

```bash
curl -X POST http://localhost:3000/recommendation/mining/run \
  -H "Content-Type: application/json" \
  -d '{
    "minSupport": 0.01,
    "minConfidence": 0.5,
    "minLift": 1.2
  }'
```

### Check Category Relations

```bash
curl http://localhost:3000/recommendation/mining/stats
```

### Expected Mining Results

Sau khi chạy mining, bạn sẽ thấy:

- **CategoryRelation** entries được tạo với high `weight`
- `addToCartCount` và `createOrderCount` reflect actual patterns
- `Lift > 1.2` cho các rules đã seed
- `Confidence > 0.5` (thực tế sẽ gần 0.85)

## Performance

### Estimated Runtime

- **Small dataset** (< 1,000 users): ~1-2 minutes
- **Medium dataset** (1,000-10,000 users): ~5-10 minutes
- **Large dataset** (22,378 users): ~15-30 minutes

### Optimization Notes

- Uses batching for database operations
- Progress indicator every 1,000 users
- Limits to 50 products per category
- Transaction-safe operations

## Troubleshooting

### Missing Categories

```
⚠️  Category not found: computers.components.cpu
```

**Solution**: Run category migration first

```bash
npm run migrate:category-original-name
```

### No Products in Category

```
⚠️  computers.components.cpu: No products found
```

**Solution**:

1. Check if products exist in that category
2. Verify category tree structure
3. Run product seeding if needed

### Memory Issues

If script fails with out-of-memory:

1. Reduce `MAX_ORDERS_PER_USER`
2. Reduce `take: 50` in product query
3. Process users in batches

## Next Steps

After seeding:

1. ✅ Run mining algorithm: `POST /recommendation/mining/run`
2. ✅ Check statistics: `GET /recommendation/mining/stats`
3. ✅ Verify CategoryRelation table has high-weight relationships
4. ✅ Test recommendations API with actual user behavior

## Data Cleanup

To reset and re-seed:

```bash
# Delete all activity logs
DELETE FROM "UserActivityLog" WHERE "activityType" = 'CREATE_ORDER';

# Delete all synthetic orders
DELETE FROM "Order" WHERE "status" = 'DELIVERED';

# Then re-run seeding
npm run seed:synthetic-activity-logs
```
