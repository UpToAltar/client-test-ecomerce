# 🔧 Fix: GHN API IP Restriction Error

## ❌ Lỗi:

```
Failed to create order: Address convert from fail:
callGoogleAPI: invalid google status [REQUEST_DENIED],
message: [This IP, site or mobile application is not authorized to use this API key.
Request received from IP address 103.191.145.176, with empty referer]
```

## 🔍 Nguyên nhân:

**GHN API Token có IP restriction.** Server của bạn (IP: `103.191.145.176`) không được phép gọi API với token hiện tại.

---

## ✅ Giải pháp:

### **Option 1: Whitelist IP trong GHN Dashboard (Khuyên dùng)**

1. **Đăng nhập GHN Dashboard:**
   - Production: https://khachhang.giaohangnhanh.vn/
   - Sandbox/Test: https://5sao.ghn.dev/

2. **Vào Cài đặt → API:**
   - Tìm API key: `a51f92f3-b210-11f0-b040-4e257d8388b4`
   - Hoặc tạo key mới

3. **Thêm IP vào Whitelist:**

   ```
   103.191.145.176
   ```

   Hoặc thêm dải IP nếu server có nhiều IP:

   ```
   103.191.145.0/24
   ```

4. **Hoặc BỎ IP Restriction:**
   - Chọn "Allow all IPs" (cho phép tất cả IP)
   - ⚠️ **Lưu ý:** Kém bảo mật hơn nhưng dễ dùng cho development

---

### **Option 2: Sửa config môi trường (Test vs Production)**

Hiện tại `.env` có config **MÂU THUẪN:**

```properties
# ❌ SAI - Dùng production host nhưng test mode
GHN_HOST=https://online-gateway.ghn.vn  # PRODUCTION
GHN_TEST_MODE=true                        # TEST MODE
```

#### **Nếu dùng TEST/Sandbox (Development):**

```properties
# Test environment - Free, không cần whitelist IP
GHN_TOKEN=<lấy_từ_https://5sao.ghn.dev/>
GHN_SHOP_ID=<test_shop_id>
GHN_HOST=https://dev-online-gateway.ghn.vn
GHN_TEST_MODE=true
GHN_TRACKING_HOST=https://dev-online-gateway.ghn.vn
```

**Cách lấy Test Token:**

1. Vào https://5sao.ghn.dev/
2. Đăng ký tài khoản test
3. Vào Cài đặt → API
4. Copy token (thường **KHÔNG có IP restriction**)

#### **Nếu dùng PRODUCTION (Live):**

```properties
# Production environment - Cần whitelist IP
GHN_TOKEN=a51f92f3-b210-11f0-b040-4e257d8388b4
GHN_SHOP_ID=197765
GHN_HOST=https://online-gateway.ghn.vn
GHN_TEST_MODE=false
GHN_TRACKING_HOST=https://tracking.ghn.vn
```

**Sau đó PHẢI whitelist IP `103.191.145.176`** trong GHN Dashboard.

---

### **Option 3: Tạo API Key mới không có IP restriction**

1. Vào GHN Dashboard
2. **Cài đặt → API → Tạo Token mới**
3. **KHÔNG chọn "Giới hạn IP"**
4. Copy token mới
5. Update `.env`:
   ```properties
   GHN_TOKEN=<new_token_here>
   ```

---

## 🧪 Test sau khi fix:

### **1. Test Calculate Fee:**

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

# Expected: ✅ Không có lỗi IP restriction
```

### **2. Test Create Order:**

```bash
POST http://localhost:3000/order/create
# Expected: ✅ GHN order được tạo thành công
```

### **3. Check logs:**

```
[SHARED_SHIPPING] ========== DEBUG ORDER SHIPPING DATA ==========
[SHARED_SHIPPING] GHN Config Check:
[SHARED_SHIPPING]   - GHN Client exists: true
[SHARED_SHIPPING]   - Expected to call: https://online-gateway.ghn.vn
[SHARED_SHIPPING]   - Test mode: true  ⚠️ MÂU THUẪN!
[SHARED_SHIPPING]   - Shop ID: 197765
[SHARED_SHIPPING]   - Token: a51f92f3-b210-11f0...
```

---

## 📋 Checklist:

### ✅ **Development (Khuyên dùng):**

```bash
# 1. Đổi sang test environment
GHN_HOST=https://dev-online-gateway.ghn.vn
GHN_TEST_MODE=true

# 2. Lấy test token từ https://5sao.ghn.dev/
GHN_TOKEN=<test_token>
GHN_SHOP_ID=<test_shop_id>

# 3. Test lại
npm run start:dev
```

### ✅ **Production:**

```bash
# 1. Giữ nguyên production config
GHN_HOST=https://online-gateway.ghn.vn
GHN_TEST_MODE=false
GHN_TOKEN=a51f92f3-b210-11f0-b040-4e257d8388b4
GHN_SHOP_ID=197765

# 2. Whitelist IP trong GHN Dashboard
# Thêm IP: 103.191.145.176

# 3. Restart server
npm run start:prod
```

---

## 🎯 Khuyến nghị:

### **Cho Development:**

- ✅ Dùng **Test/Sandbox environment**
- ✅ **Không cần whitelist IP**
- ✅ Free, unlimited requests
- ✅ Dễ test, không ảnh hưởng production data

### **Cho Production:**

- ✅ Dùng **Production environment**
- ✅ **Phải whitelist IP** của server
- ✅ Hoặc dùng **VPN/Proxy** với fixed IP
- ⚠️ Cẩn thận với real orders và real shipping

---

## 🔗 Resources:

- **GHN Production Dashboard:** https://khachhang.giaohangnhanh.vn/
- **GHN Test Dashboard:** https://5sao.ghn.dev/
- **GHN API Docs:** https://api.ghn.vn/home/docs/detail
- **Contact GHN Support:** support@ghn.vn hoặc hotline 1900 2677

---

## 🐛 Common Issues:

### **Issue 1: "invalid google status [REQUEST_DENIED]"**

- ✅ Fix: Whitelist IP hoặc dùng test environment

### **Issue 2: "Shop không tồn tại"**

- ✅ Fix: Đảm bảo `GHN_SHOP_ID` đúng với môi trường (test hoặc prod)

### **Issue 3: Token expired**

- ✅ Fix: Tạo token mới trong GHN Dashboard

### **Issue 4: Config mâu thuẫn (prod host + test mode)**

- ✅ Fix: Chọn 1 môi trường và config đồng bộ
