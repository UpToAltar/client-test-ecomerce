# ✅ Fix: GHN Direct Call (Không dùng Queue)

## 🐛 Vấn đề:

Khi bỏ Redis/BullMQ và chuyển từ **queue-based** sang **direct call**, GHN API bị lỗi:

```
Failed to create order: Address convert from fail
```

## 🔍 Nguyên nhân:

### **Code CŨ (ShippingConsumer - Hoạt động OK):**

```typescript
// src/shared/queue/consumer/shipping.consumer.ts - Line ~424
const ghnOrderData = {
  from_address: orderShipping.fromAddress || '',
  from_name: orderShipping.fromName || '',
  from_phone: orderShipping.fromPhone || '',
  from_province_name: orderShipping.fromProvinceName || '', // ✅ CÓ
  from_district_name: orderShipping.fromDistrictName || '', // ✅ CÓ
  from_ward_name: orderShipping.fromWardName || '', // ✅ CÓ
  to_address: orderShipping.toAddress || '',
  to_name: orderShipping.toName || '',
  to_phone: orderShipping.toPhone || '',
  to_district_id: orderShipping.toDistrictId || 0,
  to_ward_code: orderShipping.toWardCode || '',
  service_id: orderShipping.serviceId || 0
  // ...
}
// ✅ GỬI ĐẦY ĐỦ THÔNG TIN → HOẠT ĐỘNG
```

### **Code MỚI (SharedShippingRepo - Bị lỗi):**

```typescript
// src/shared/repositories/shared-shipping.repo.ts - Line ~358
const createOrderData: any = {
  pick_station_id: 1444, // ❌ Cố dùng pick_station_id
  // ❌ THIẾU from_province_name, from_district_name, from_ward_name
  to_address: orderShipping.toAddress || '',
  to_name: orderShipping.toName || '',
  to_phone: orderShipping.toPhone || '',
  to_district_id: orderShipping.toDistrictId || 0,
  to_ward_code: orderShipping.toWardCode || '',
  service_id: orderShipping.serviceId || 0
  // ...
}
// ❌ THIẾU THÔNG TIN → BỊ LỖI
```

## ✅ Giải pháp:

**Copy logic từ ShippingConsumer (đã hoạt động ổn định)**

### 1. Fix `shared-shipping.repo.ts` (Online Payment):

```typescript
// Line ~338
const codAmount = orderShipping.codAmount || 0

// Copy logic từ ShippingConsumer (đã hoạt động ổn định)
const createOrderData = {
  from_address: orderShipping.fromAddress || '',
  from_name: orderShipping.fromName || '',
  from_phone: orderShipping.fromPhone || '',
  from_province_name: orderShipping.fromProvinceName || '', // ✅ THÊM LẠI
  from_district_name: orderShipping.fromDistrictName || '', // ✅ THÊM LẠI
  from_ward_name: orderShipping.fromWardName || '', // ✅ THÊM LẠI
  to_address: orderShipping.toAddress || '',
  to_name: orderShipping.toName || '',
  to_phone: orderShipping.toPhone || '',
  to_district_id: orderShipping.toDistrictId || 0,
  to_ward_code: orderShipping.toWardCode || '',
  service_id: orderShipping.serviceId || 0,
  service_type_id: orderShipping.serviceTypeId || 0,
  weight: orderShipping.weight || 0,
  length: orderShipping.length || 0,
  width: orderShipping.width || 0,
  height: orderShipping.height || 0,
  cod_amount: codAmount,
  required_note: orderShipping.requiredNote || 'CHOTHUHANG',
  client_order_code: orderId,
  payment_type_id: codAmount > 0 ? 2 : 1, // 1 = PREPAID, 2 = COD
  items: [
    {
      name: 'Sản phẩm',
      quantity: 1,
      weight: orderShipping.weight || 0
    }
  ]
}
```

### 2. Fix `order.service.ts` (COD Orders):

```typescript
// Line ~275
const ghnOrderData = {
  from_address: shopAddressRecord.street || '',
  from_name: shopData.name,
  from_phone: normalizePhoneForGHN(shopAddressRecord.phoneNumber || shopData.phoneNumber) || '0987654321',
  from_province_name: shopAddressRecord.province || '', // ✅ THÊM LẠI
  from_district_name: shopAddressRecord.district || '', // ✅ THÊM LẠI
  from_ward_name: shopAddressRecord.ward || '', // ✅ THÊM LẠI

  to_name: shop.receiver.name,
  to_phone: normalizePhoneForGHN(shop.receiver.phone),
  to_address: shop.receiver.address,
  to_ward_code: shop.receiver.wardCode || '',
  to_district_id: shop.receiver.districtId || 0,

  client_order_code: `SSPX${order.id}`,
  cod_amount: codAmount,
  weight: info.weight,
  length: info.length,
  width: info.width,
  height: info.height,
  service_id: info.service_id,
  service_type_id: info.service_type_id,
  items: shop.cartItemIds.map((cartItemId) => ({
    name: `Item ${cartItemId.substring(0, 6)}`,
    quantity: 1,
    weight: info.weight
  })),
  payment_type_id: GHN_PAYMENT_TYPE.COD,
  note: info.note,
  required_note: info.required_note || 'CHOTHUHANG'
}
```

---

## 📋 Changes Summary:

### ✅ **Đã thêm lại:**

- `from_province_name`
- `from_district_name`
- `from_ward_name`

### ❌ **Đã loại bỏ:**

- `pick_station_id` (hardcode 1444)
- `from_ward_code` (GHN API không hỗ trợ field này cho FROM)
- `from_district_id` (GHN API không hỗ trợ field này cho FROM)

### 📝 **Giữ nguyên:**

- `to_ward_code` (người nhận - BẮT BUỘC)
- `to_district_id` (người nhận - BẮT BUỘC)

---

## 🎯 Kết quả:

### ✅ **Thành công:**

```
========== GHN CREATE ORDER API ==========
Request to GHN: {
  "from_province_name": "Hà Nội",
  "from_district_name": "Quận Hà Đông",
  "from_ward_name": "Phường Mỗ Lao",
  "to_ward_code": "1A0101",
  "to_district_id": 1454,
  ...
}
GHN Response: {
  "order_code": "ABC123",
  "total_fee": 28000
}
Updated successfully!
```

### ❌ **Trước khi fix:**

```
Failed to create order: Address convert from fail
```

---

## 📖 Kết luận:

**Không cần skip Google API validation!**

GHN API **cần đầy đủ thông tin địa chỉ người gửi** (province/district/ward names) để hoạt động đúng. Code cũ trong ShippingConsumer đã đúng từ đầu, chỉ cần giữ nguyên logic đó khi chuyển sang direct call.

### **Bài học:**

- ✅ Khi refactor, nên **giữ nguyên logic đã hoạt động**
- ❌ Không nên tự ý thêm `pick_station_id` hoặc loại bỏ required fields
- 📝 GHN API **từ chối** field `from_ward_code`/`from_district_id` (không tồn tại trong type definition)
- ✅ GHN API **yêu cầu** `from_province_name`/`from_district_name`/`from_ward_name`
