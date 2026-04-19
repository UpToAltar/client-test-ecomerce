# 🔧 Fix: GHN Google Maps API Error

## ❌ Lỗi gặp phải:

```
Failed to create order: Address convert from fail:
callGoogleAPI: invalid google status [REQUEST_DENIED]
message: This IP, site or mobile application is not authorized to use this API key.
Request received from IP address 103.191.145.176, with empty referer
```

## 🔍 Nguyên nhân:

GHN API sử dụng **Google Maps Geocoding API** để validate địa chỉ khi bạn gửi:

- `from_ward_name` (tên phường)
- `from_district_name` (tên quận)
- `from_province_name` (tên tỉnh)
- Hoặc địa chỉ dạng text không có mã code

**Vấn đề:** Google API key của GHN bị restrict IP, không cho phép server của bạn (103.191.145.176) gọi API.

## ✅ Giải pháp đã triển khai:

### **Dùng ward_code + district_id thay vì ward_name + district_name**

Khi GHN nhận được **ward_code** và **district_id**, nó sẽ **SKIP việc gọi Google Maps API** để validate địa chỉ.

### **Code đã update:**

#### 1. **Online Payment Orders** (`shared-shipping.repo.ts` - line ~338)

```typescript
// ❌ BEFORE: Gửi ward_name/district_name → GHN gọi Google API
const createOrderData = {
  from_ward_name: orderShipping.fromWardName || '',
  from_district_name: orderShipping.fromDistrictName || '',
  from_province_name: orderShipping.fromProvinceName || '',
  to_ward_code: orderShipping.toWardCode,
  to_district_id: orderShipping.toDistrictId
  // ...
}

// ✅ AFTER: Chỉ gửi ward_code/district_id → Skip Google API
const createOrderData = {
  from_ward_code: orderShipping.fromWardCode || '',
  from_district_id: orderShipping.fromDistrictId,
  // KHÔNG gửi ward_name/district_name/province_name
  to_ward_code: orderShipping.toWardCode,
  to_district_id: orderShipping.toDistrictId
  // ...
}
```

#### 2. **COD Orders** (`order.service.ts` - line ~275)

```typescript
// ❌ BEFORE:
const ghnOrderData = {
  from_province_name: shopAddressRecord.province || '',
  from_district_name: shopAddressRecord.district || '',
  from_ward_name: shopAddressRecord.ward || '',
  to_ward_code: shop.receiver.wardCode || '',
  to_district_id: shop.receiver.districtId || 0
  // ...
}

// ✅ AFTER:
const ghnOrderData = {
  from_ward_code: shopAddressRecord.wardCode || '',
  from_district_id: shopAddressRecord.districtId || 0,
  // Skip ward/district/province names
  to_ward_code: shop.receiver.wardCode || '',
  to_district_id: shop.receiver.districtId || 0
  // ...
}
```

---

## 📋 Checklist để tránh lỗi này:

### ✅ **Bắt buộc phải có:**

1. **`to_ward_code`** - Mã phường/xã người nhận (string)
2. **`to_district_id`** - Mã quận/huyện người nhận (number)
3. **`from_ward_code`** - Mã phường/xã người gửi (string)
4. **`from_district_id`** - Mã quận/huyện người gửi (number)

### ❌ **KHÔNG nên gửi (nếu có codes):**

- `from_ward_name`
- `from_district_name`
- `from_province_name`
- `to_ward_name` (không cần vì đã có to_ward_code)
- `to_district_name`
- `to_province_name`

---

## 🧪 Test sau khi fix:

### **Test 1: Create Order COD**

```bash
POST http://localhost:3000/order/create
Body:
{
  "shops": [{
    "shopId": "xxx",
    "cartItemIds": ["yyy"],
    "receiver": {
      "name": "Nguyen Van A",
      "phone": "0987654321",
      "address": "123 Nguyen Trai",
      "wardCode": "1A0101",      # ✅ BẮT BUỘC
      "districtId": 1454          # ✅ BẮT BUỘC
    },
    "paymentMethod": "COD",
    "shippingInfo": {
      "service_id": 53320,
      "service_type_id": 2,
      "weight": 1000,
      "length": 20,
      "width": 15,
      "height": 10,
      "shippingFee": 25000
    }
  }]
}

# Expected logs:
# ========== CREATE GHN ORDER (COD) ==========
# GHN Order Data: {
#   "from_ward_code": "...",
#   "from_district_id": 1234,
#   "to_ward_code": "1A0101",
#   "to_district_id": 1454
# }
# GHN Result: { "success": true, "orderCode": "ABC123" }  ✅
```

### **Test 2: Online Payment Order**

```bash
POST http://localhost:3000/order/create
# Tạo order với paymentMethod: "ONLINE"
# Sau đó thanh toán thành công

# Expected logs trong payment callback:
# ========== GHN CREATE ORDER API (Online Payment) ==========
# Request to GHN: {
#   "from_ward_code": "...",
#   "from_district_id": 1234,
#   "to_ward_code": "1A0101",
#   "to_district_id": 1454
# }
# GHN Response: { "order_code": "ABC123", "total_fee": 28000 }  ✅
```

---

## 🔎 Debug nếu vẫn lỗi:

### **1. Check ward_code và district_id trong database:**

```sql
-- Check Address table
SELECT id, "districtId", "wardCode", district, ward
FROM "Address"
WHERE "userId" = 'your-shop-id';

-- Check OrderShipping
SELECT
  "orderId",
  "fromWardCode", "fromDistrictId",
  "toWardCode", "toDistrictId"
FROM "OrderShipping"
WHERE "orderId" = 'your-order-id';
```

### **2. Verify ward_code format:**

- Ward code phải đúng format của GHN (ví dụ: "1A0101", "20101")
- District ID phải là số nguyên dương (ví dụ: 1454, 3440)

### **3. Check logs:**

```bash
# Console logs sẽ hiện request data gửi đến GHN:
========== GHN CREATE ORDER API ==========
Request to GHN: {
  "from_ward_code": "???",        # Phải có giá trị
  "from_district_id": ???,        # Phải > 0
  "to_ward_code": "1A0101",       # Phải có giá trị
  "to_district_id": 1454,         # Phải > 0
  "from_ward_name": undefined,    # KHÔNG có → OK ✅
  "from_district_name": undefined # KHÔNG có → OK ✅
}
```

---

## 📝 Lưu ý quan trọng:

### **1. ward_code vs ward_name:**

```typescript
// ✅ ĐÚNG - Dùng code
{
  to_ward_code: "1A0101",
  to_district_id: 1454
}

// ❌ SAI - Dùng name → GHN gọi Google API
{
  to_ward_name: "Phường Mỗ Lao",
  to_district_name: "Quận Hà Đông",
  to_province_name: "Hà Nội"
}
```

### **2. Frontend phải gửi wardCode + districtId:**

```typescript
// Frontend form data:
{
  receiver: {
    name: "Nguyen Van A",
    phone: "0987654321",
    address: "123 Nguyen Trai",
    wardCode: "1A0101",      // ✅ Lấy từ GHN API getWards()
    districtId: 1454,        // ✅ Lấy từ GHN API getDistricts()
    // Không cần ward/district/province names
  }
}
```

### **3. Shop address cũng phải có codes:**

```sql
-- Update shop address nếu chưa có:
UPDATE "Address"
SET
  "districtId" = 1454,
  "wardCode" = '1A0101'
WHERE "userId" = 'shop-user-id'
  AND ("districtId" IS NULL OR "wardCode" IS NULL);
```

---

## 🎯 Kết quả mong đợi:

### ✅ **Thành công:**

- Log không có lỗi "Address convert from fail"
- GHN response có `order_code` và `total_fee`
- OrderShipping.status = "CREATED"
- OrderShipping.orderCode có giá trị

### ❌ **Nếu vẫn lỗi:**

1. Check wardCode và districtId có giá trị hợp lệ không
2. Verify với GHN API `getWards()` và `getDistricts()`
3. Contact GHN support nếu codes đúng mà vẫn lỗi

---

## 🔗 GHN API References:

- **Get Wards:** `GET https://dev-online-gateway.ghn.vn/shiip/public-api/master-data/ward`
- **Get Districts:** `GET https://dev-online-gateway.ghn.vn/shiip/public-api/master-data/district`
- **Create Order:** `POST https://dev-online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/create`

**Docs:** https://api.ghn.vn/home/docs/detail?id=78
