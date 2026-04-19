# 🔍 GHN API Debug Guide

## 📍 Các điểm gọi GHN API trong hệ thống

### 1️⃣ **Tính phí vận chuyển (Calculate Shipping Fee)**

**File:** `src/routes/shipping/ghn/shipping-ghn.service.ts`

**Method:** `calculateShippingFee()` - Line ~186-245

```typescript
// API endpoint được gọi:
await this.ghnService.calculateFee.calculateShippingFee(shipData)

// Input data:
{
  ShopID: shopId,
  to_district_id: toDistrictId,
  to_ward_code: toWardCode,
  height, weight, length, width,
  service_type_id, service_id,
  from_district_id: fromDistrictId,
  from_ward_code: fromWardCode,
  insurance_value, coupon, cod_failed_amount, cod_value,
  items: [{ name: 'Package', quantity: 1, height, weight, length, width }]
}

// Response chứa:
response.total_fee // <--- Đây là shippingFee
response.service_fee
response.insurance_fee
```

**Cách debug:**

```bash
# Thêm log vào shipping-ghn.service.ts line ~242:
console.log('[GHN_CALCULATE_FEE] Request:', JSON.stringify(shipData, null, 2))
const response = await this.ghnService.calculateFee.calculateShippingFee(shipData)
console.log('[GHN_CALCULATE_FEE] Response:', JSON.stringify(response, null, 2))
```

---

### 2️⃣ **Tạo đơn hàng GHN (Create Order)**

#### A. Cho COD orders (tạo ngay khi create order)

**File:** `src/routes/order/order.service.ts`

**Method:** `create()` - Line ~273-331

```typescript
// Nếu isCod = true, tạo GHN order ngay:
const ghnOrderData = {
  from_address, from_name, from_phone, from_province_name, from_district_name, from_ward_name,
  to_name, to_phone, to_address, to_ward_code, to_district_id,
  client_order_code: `SSPX${order.id}`,
  cod_amount: codAmount, // Số tiền cần thu hộ
  shippingFee: info.shippingFee ?? 0,
  weight, length, width, height,
  service_id, service_type_id,
  payment_type_id: GHN_PAYMENT_TYPE.COD, // = 2
  required_note: 'CHOTHUHANG',
  items: [...]
}

// Gọi API:
await this.sharedShippingRepo.createGHNOrderDirectly(ghnOrderData, order.id)
```

**File thực thi:** `src/shared/repositories/shared-shipping.repo.ts`

**Method:** `createGHNOrderDirectly()` - Line ~426-450

```typescript
// API call:
const ghnResponse = await this.ghnClient.order.createOrder(ghnOrderData)

// Response:
ghnResponse.order_code // Mã vận đơn GHN
ghnResponse.total_fee // Phí ship thực tế từ GHN <--- CẬP NHẬT VÀO shippingFee
ghnResponse.expected_delivery_time

// Update vào DB:
await this.prismaService.orderShipping.update({
  where: { orderId },
  data: {
    orderCode: ghnResponse.order_code,
    status: 'CREATED',
    shippingFee: ghnResponse.total_fee // <--- GHI ĐÈ shippingFee từ response
  }
})
```

#### B. Cho Online Payment orders (tạo sau khi thanh toán)

**File:** `src/shared/repositories/shared-payment.repo.ts`

**Method:** `updatePaymentStatus()` - Line ~61

```typescript
// Sau khi thanh toán thành công:
const result = await this.sharedShippingRepository.createGHNOrderForOrder(order.id)
```

**File thực thi:** `src/shared/repositories/shared-shipping.repo.ts`

**Method:** `createGHNOrderForOrder()` - Line ~293-421

```typescript
// Lấy data từ OrderShipping (đã lưu ở bước create order):
const orderShipping = await this.prismaService.orderShipping.findUnique({
  where: { orderId }
})

// Tạo data cho GHN:
const createOrderData = {
  client_order_code: orderId,
  from_name,
  from_phone,
  from_address,
  from_ward_name,
  from_district_name,
  from_province_name,
  to_name,
  to_phone,
  to_address,
  to_ward_code,
  to_district_id,
  cod_amount: orderShipping.codAmount || 0,
  weight,
  length,
  width,
  height,
  service_id,
  service_type_id,
  payment_type_id: codAmount > 0 ? 2 : 1, // 2: COD, 1: Người gửi trả phí
  required_note: 'CHOTHUHANG',
  items: [{ name: `Đơn hàng ${orderId.substring(0, 8)}`, quantity: 1, weight }]
}

// Call GHN API:
const ghnResponse = await this.ghnClient.order.createOrder(createOrderData)

// Update shippingFee:
await this.prismaService.orderShipping.update({
  where: { orderId },
  data: {
    orderCode: ghnResponse.order_code,
    status: 'CREATED',
    shippingFee: ghnResponse.total_fee || orderShipping.shippingFee
  }
})
```

---

## 🔧 Cách Debug Từng Bước

### Step 1: Debug Calculate Fee (Frontend gọi để tính phí ship)

```typescript
// File: src/routes/shipping/ghn/shipping-ghn.service.ts
// Line ~242, thêm log:

console.log('========== GHN CALCULATE FEE ==========')
console.log('Request:', JSON.stringify(shipData, null, 2))

const response = await this.ghnService.calculateFee.calculateShippingFee(shipData)

console.log('Response:', JSON.stringify(response, null, 2))
console.log('Total Fee:', response.total_fee)
console.log('==========================================')
```

### Step 2: Debug Create Order - COD

```typescript
// File: src/routes/order/order.service.ts
// Line ~317, thêm log:

console.log('========== CREATE GHN ORDER (COD) ==========')
console.log('Order ID:', order.id)
console.log('COD Amount:', codAmount)
console.log('GHN Order Data:', JSON.stringify(ghnOrderData, null, 2))

const ghnResult = await this.sharedShippingRepo.createGHNOrderDirectly(ghnOrderData, order.id)

console.log('GHN Result:', JSON.stringify(ghnResult, null, 2))
console.log('============================================')
```

### Step 3: Debug Create GHN Order API Call

```typescript
// File: src/shared/repositories/shared-shipping.repo.ts
// Line ~430 (trong createGHNOrderDirectly), thêm log:

console.log('========== GHN CREATE ORDER API ==========')
console.log('Request to GHN:', JSON.stringify(ghnOrderData, null, 2))

const ghnResponse = await this.ghnClient.order.createOrder(ghnOrderData)

console.log('GHN Response:', JSON.stringify(ghnResponse, null, 2))
console.log('Order Code:', ghnResponse.order_code)
console.log('Total Fee from GHN:', ghnResponse.total_fee)
console.log('==========================================')
```

### Step 4: Debug OrderShipping Update

```typescript
// File: src/shared/repositories/shared-shipping.repo.ts
// Line ~445, thêm log:

const updateData = {
  orderCode: ghnResponse.order_code,
  status: 'CREATED',
  shippingFee: ghnResponse.total_fee
}

console.log('========== UPDATE ORDER SHIPPING ==========')
console.log('Order ID:', orderId)
console.log('Update Data:', JSON.stringify(updateData, null, 2))

await this.prismaService.orderShipping.update({
  where: { orderId },
  data: updateData
})

console.log('Updated successfully!')
console.log('===========================================')
```

### Step 5: Debug Order Retrieval (List/Detail)

```typescript
// File: src/routes/order/order.repo.ts
// Line ~94 (trong list method), thêm log:

const ordersWithOrderCode = data.map((order) => {
  const { shipping, ...orderWithoutShipping } = order

  const totalItemCost = (order.items || []).reduce((sum, item) => sum + (item.skuPrice || 0) * (item.quantity || 0), 0)
  const totalShippingFee = shipping?.shippingFee || 0

  console.log(`Order ${order.id}:`, {
    shippingFeeFromDB: shipping?.shippingFee,
    totalShippingFee,
    orderCode: shipping?.orderCode
  })

  // ... rest of code
})
```

---

## 🧪 Test Flow Debug

### Test 1: Calculate Fee (API call từ frontend)

```bash
POST http://localhost:3000/shipping/ghn/calculate-fee
Body:
{
  "cartItemId": "xxx",
  "weight": 1000,
  "length": 20,
  "width": 15,
  "height": 10,
  "service_type_id": 2
}

# Check logs để xem:
# - Request gửi đến GHN có đúng không?
# - Response.total_fee có trả về không?
```

### Test 2: Create Order COD

```bash
POST http://localhost:3000/order/create
Body:
{
  "shops": [{
    "shopId": "xxx",
    "cartItemIds": ["yyy"],
    "receiver": {...},
    "paymentMethod": "COD",
    "shippingInfo": {
      "service_id": 123,
      "service_type_id": 2,
      "weight": 1000,
      "length": 20,
      "width": 15,
      "height": 10,
      "shippingFee": 25000  // <--- Từ calculate fee
    }
  }]
}

# Check logs:
# 1. OrderShipping được tạo với shippingFee từ input
# 2. GHN API được gọi với data đúng
# 3. GHN response.total_fee ghi đè shippingFee
# 4. OrderShipping.shippingFee được update = total_fee từ GHN
```

### Test 3: Get Order List

```bash
GET http://localhost:3000/order/list

# Check logs:
# - shipping.shippingFee có giá trị không?
# - totalShippingFee trong response có đúng không?
```

---

## 🐛 Common Issues

### Issue 1: shippingFee = 0 trong response

**Nguyên nhân:**

- GHN API không trả về `total_fee`
- OrderShipping chưa được update sau khi gọi GHN
- Order chưa có shipping info (status = DRAFT)

**Debug:**

```sql
-- Check trong database:
SELECT id, "orderCode", status, "shippingFee", "createdAt"
FROM "OrderShipping"
WHERE "orderId" = 'your-order-id';
```

### Issue 2: GHN API error

**Nguyên nhân:**

- Missing required fields (to_ward_code, to_district_id, etc.)
- Invalid shop_id hoặc token
- Service không available

**Debug:**

```typescript
// Check GHN client config:
console.log('GHN Config:', {
  shopId: this.configService.get('GHN_SHOP_ID'),
  token: this.configService.get('GHN_TOKEN')?.substring(0, 20) + '...'
})
```

---

## 📊 Data Flow Summary

```
1. User calculates shipping fee (frontend)
   ↓
   shipping-ghn.service.ts → calculateShippingFee()
   → GHN API: calculateFee.calculateShippingFee()
   → Returns: response.total_fee
   ↓
2. User creates order with shippingFee from step 1
   ↓
   order.service.ts → create()
   → Creates OrderShipping with input shippingFee (Line ~224-267)
   → If COD: calls createGHNOrderDirectly() (Line ~322)
   ↓
3. Create GHN order
   ↓
   shared-shipping.repo.ts → createGHNOrderDirectly()
   → GHN API: ghnClient.order.createOrder()
   → Returns: ghnResponse.total_fee *** GHI ĐÈ shippingFee ***
   → Updates OrderShipping.shippingFee = ghnResponse.total_fee (Line ~445)
   ↓
4. Get order list/detail
   ↓
   order.repo.ts → list() / detail()
   → Include shipping.shippingFee from DB
   → Return totalShippingFee = shipping?.shippingFee || 0
```

---

## 🎯 Key Points

1. **shippingFee được tính 2 lần:**
   - Lần 1: Frontend gọi `calculateShippingFee()` để hiển thị cho user
   - Lần 2: Khi tạo GHN order, GHN trả về `total_fee` (có thể khác lần 1)

2. **total_fee từ GHN là giá trị cuối cùng:**
   - Luôn dùng `ghnResponse.total_fee` làm shippingFee chính thức
   - Ghi đè giá trị shippingFee ban đầu

3. **COD vs Online Payment:**
   - COD: Tạo GHN order ngay khi create order
   - Online: Tạo GHN order sau khi thanh toán thành công

4. **OrderShipping status:**
   - `DRAFT`: Chưa tạo GHN order
   - `CREATED`: Đã tạo GHN order thành công
   - `FAILED`: Tạo GHN order thất bại
