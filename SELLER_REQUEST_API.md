# API Seller Request - Yêu cầu trở thành Seller

## 📋 Tổng quan

API này cho phép user gửi yêu cầu trở thành seller và admin duyệt/từ chối các yêu cầu đó.

**Base URL:** `/seller-requests`

---

## 🔐 Authentication

Tất cả API đều yêu cầu Bearer Token trong header:

```
Authorization: Bearer <access_token>
```

---

## 👤 USER APIs

### 1. Tạo yêu cầu trở thành Seller

**Endpoint:** `POST /seller-requests`

**Mô tả:** User gửi yêu cầu trở thành seller. Mỗi user chỉ có thể có 1 request PENDING tại một thời điểm.

**Request Body:**

```json
{
  "shopName": "Cửa hàng ABC", // required, 3-500 ký tự
  "shopDescription": "Chuyên bán...", // optional, max 2000 ký tự
  "businessLicense": "0123456789", // optional, giấy phép KD
  "taxCode": "0123456789" // optional, mã số thuế
}
```

**Response Success (201):**

```json
{
  "message": "Gửi yêu cầu trở thành seller thành công. Vui lòng chờ admin duyệt.",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "shopName": "Cửa hàng ABC",
    "shopDescription": "Chuyên bán...",
    "businessLicense": "0123456789",
    "taxCode": "0123456789",
    "status": "PENDING",
    "rejectionReason": null,
    "approvedById": null,
    "approvedAt": null,
    "rejectedById": null,
    "rejectedAt": null,
    "createdAt": "2025-11-22T10:00:00Z",
    "updatedAt": "2025-11-22T10:00:00Z",
    "user": {
      "id": "uuid",
      "name": "Nguyễn Văn A",
      "email": "user@example.com",
      "phoneNumber": "0987654321"
    }
  }
}
```

**Error Responses:**

```json
// 400 - Đã gửi request trước đó
{
  "message": [
    {
      "message": "Bạn đã gửi yêu cầu trở thành seller trước đó",
      "path": "sellerRequest"
    }
  ],
  "error": "Bad Request",
  "statusCode": 400
}

// 400 - Đã là seller
{
  "message": [
    {
      "message": "Bạn đã là seller rồi",
      "path": "user"
    }
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

**Luồng xử lý:**

1. Check user đã là seller chưa → Nếu rồi thì throw error
2. Check đã có request PENDING chưa → Nếu có thì throw error
3. Tạo request mới với status PENDING
4. Response về cho user

---

### 2. Xem yêu cầu của mình

**Endpoint:** `GET /seller-requests/my-request`

**Mô tả:** User xem request gần nhất của mình (PENDING/APPROVED/REJECTED)

**Response Success (200):**

```json
{
  "message": "Lấy thông tin yêu cầu seller thành công",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "shopName": "Cửa hàng ABC",
    "shopDescription": "Chuyên bán...",
    "businessLicense": "0123456789",
    "taxCode": "0123456789",
    "status": "PENDING",  // hoặc "APPROVED", "REJECTED"
    "rejectionReason": null,
    "approvedById": null,
    "approvedAt": null,
    "rejectedById": null,
    "rejectedAt": null,
    "createdAt": "2025-11-22T10:00:00Z",
    "updatedAt": "2025-11-22T10:00:00Z"
  }
}

// Nếu chưa có request nào
{
  "message": "Lấy thông tin yêu cầu seller thành công",
  "data": null
}
```

**Luồng xử lý:**

1. Tìm request gần nhất của user (order by createdAt desc)
2. Response về (null nếu chưa có)

---

## 🛡️ ADMIN APIs

### 3. Lấy danh sách tất cả requests

**Endpoint:** `GET /seller-requests`

**Permissions:** Chỉ Admin

**Query Parameters:**

```
?page=1              // optional, default: 1
&limit=10            // optional, default: 10
&status=PENDING      // optional, filter by status (PENDING/APPROVED/REJECTED)
```

**Response Success (200):**

```json
{
  "message": "Lấy danh sách yêu cầu seller thành công",
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "shopName": "Cửa hàng ABC",
      "shopDescription": "Chuyên bán...",
      "businessLicense": "0123456789",
      "taxCode": "0123456789",
      "status": "PENDING",
      "rejectionReason": null,
      "approvedById": null,
      "approvedAt": null,
      "rejectedById": null,
      "rejectedAt": null,
      "createdAt": "2025-11-22T10:00:00Z",
      "updatedAt": "2025-11-22T10:00:00Z",
      "user": {
        "id": "uuid",
        "name": "Nguyễn Văn A",
        "email": "user@example.com",
        "phoneNumber": "0987654321"
      }
    }
  ],
  "metadata": {
    "totalItems": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### 4. Duyệt yêu cầu seller

**Endpoint:** `PUT /seller-requests/:requestId/approve`

**Permissions:** Chỉ Admin

**Path Parameters:**

- `requestId`: UUID của request cần duyệt

**Response Success (200):**

```json
{
  "message": "Duyệt yêu cầu seller thành công",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "shopName": "Cửa hàng ABC",
    "shopDescription": "Chuyên bán...",
    "businessLicense": "0123456789",
    "taxCode": "0123456789",
    "status": "APPROVED",
    "rejectionReason": null,
    "approvedById": "admin-uuid",
    "approvedAt": "2025-11-22T11:00:00Z",
    "rejectedById": null,
    "rejectedAt": null,
    "createdAt": "2025-11-22T10:00:00Z",
    "updatedAt": "2025-11-22T11:00:00Z",
    "user": {
      "id": "uuid",
      "name": "Nguyễn Văn A",
      "email": "user@example.com",
      "phoneNumber": "0987654321"
    }
  }
}
```

**Error Responses:**

```json
// 404 - Không tìm thấy request
{
  "message": [
    {
      "message": "Không tìm thấy yêu cầu seller",
      "path": "sellerRequest"
    }
  ],
  "error": "Not Found",
  "statusCode": 404
}

// 400 - Request đã được xử lý trước đó
{
  "message": [
    {
      "message": "Yêu cầu này đã được xử lý trước đó",
      "path": "sellerRequest"
    }
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

**Luồng xử lý:**

1. Tìm request theo ID
2. Check request status phải là PENDING
3. Lấy Seller role từ database
4. Transaction:
   - Update request: status = APPROVED, approvedById, approvedAt
   - Update user: roleId = Seller role ID
5. Response về

**⚠️ Lưu ý:** Sau khi approve, user sẽ tự động được chuyển role thành Seller và có thể truy cập các API seller (tạo sản phẩm, quản lý đơn hàng, etc.)

---

### 5. Từ chối yêu cầu seller

**Endpoint:** `PUT /seller-requests/:requestId/reject`

**Permissions:** Chỉ Admin

**Path Parameters:**

- `requestId`: UUID của request cần từ chối

**Request Body:**

```json
{
  "rejectionReason": "Thông tin chưa đầy đủ, vui lòng bổ sung giấy phép kinh doanh" // required, 10-2000 ký tự
}
```

**Response Success (200):**

```json
{
  "message": "Từ chối yêu cầu seller thành công",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "shopName": "Cửa hàng ABC",
    "shopDescription": "Chuyên bán...",
    "businessLicense": null,
    "taxCode": null,
    "status": "REJECTED",
    "rejectionReason": "Thông tin chưa đầy đủ, vui lòng bổ sung giấy phép kinh doanh",
    "approvedById": null,
    "approvedAt": null,
    "rejectedById": "admin-uuid",
    "rejectedAt": "2025-11-22T11:00:00Z",
    "createdAt": "2025-11-22T10:00:00Z",
    "updatedAt": "2025-11-22T11:00:00Z",
    "user": {
      "id": "uuid",
      "name": "Nguyễn Văn A",
      "email": "user@example.com",
      "phoneNumber": "0987654321"
    }
  }
}
```

**Error Responses:** Giống như API approve

**Luồng xử lý:**

1. Tìm request theo ID
2. Check request status phải là PENDING
3. Update request: status = REJECTED, rejectedById, rejectedAt, rejectionReason
4. Response về

**⚠️ Lưu ý:** User có thể gửi lại request mới sau khi bị từ chối (fix lý do từ chối rồi gửi lại)

---

## 🎯 Luồng nghiệp vụ hoàn chỉnh

### Luồng User gửi request:

```
1. User đăng nhập với role "Client"
2. Vào trang "Trở thành Seller"
3. Điền form: Shop name, mô tả, giấy phép KD (optional)
4. Click "Gửi yêu cầu"
5. Call API: POST /seller-requests
6. Hiển thị message: "Yêu cầu đã được gửi, vui lòng chờ admin duyệt"
7. User có thể check trạng thái qua API: GET /seller-requests/my-request
```

### Luồng Admin duyệt request:

```
1. Admin đăng nhập
2. Vào trang quản lý "Seller Requests"
3. Call API: GET /seller-requests?status=PENDING để lấy danh sách
4. Xem chi tiết từng request
5. Quyết định:
   a) Duyệt: Call PUT /seller-requests/:id/approve
   b) Từ chối: Call PUT /seller-requests/:id/reject với lý do
6. User nhận được kết quả khi check lại GET /seller-requests/my-request
```

---

## 📊 Status Flow

```
PENDING → APPROVED (user được upgrade lên Seller)
   ↓
REJECTED (user có thể gửi lại request mới)
```

---

## 💡 Frontend Implementation Tips

### 1. Check user role hiện tại:

```typescript
// Nếu user đã là Seller → Ẩn nút "Trở thành Seller"
if (user.role.name === 'Seller') {
  // Hide "Become Seller" button
}
```

### 2. Check trạng thái request:

```typescript
const checkRequestStatus = async () => {
  const response = await axios.get('/seller-requests/my-request')

  if (!response.data.data) {
    // Chưa có request → Hiện form gửi request
    return 'NO_REQUEST'
  }

  const status = response.data.data.status

  if (status === 'PENDING') {
    // Đang chờ duyệt → Hiện message "Đang chờ duyệt..."
    return 'PENDING'
  }

  if (status === 'APPROVED') {
    // Đã duyệt → User giờ là Seller, redirect to seller dashboard
    return 'APPROVED'
  }

  if (status === 'REJECTED') {
    // Bị từ chối → Hiện lý do từ chối + cho phép gửi lại
    const reason = response.data.data.rejectionReason
    return { status: 'REJECTED', reason }
  }
}
```

### 3. Form validation:

```typescript
const validateForm = (data) => {
  if (!data.shopName || data.shopName.length < 3) {
    return 'Tên shop phải có ít nhất 3 ký tự'
  }

  if (data.shopName.length > 500) {
    return 'Tên shop không được vượt quá 500 ký tự'
  }

  if (data.shopDescription && data.shopDescription.length > 2000) {
    return 'Mô tả không được vượt quá 2000 ký tự'
  }

  return null
}
```

### 4. Admin Dashboard - Filter requests:

```typescript
const [filter, setFilter] = useState('PENDING')

const loadRequests = async (page = 1, status = filter) => {
  const response = await axios.get(`/seller-requests?page=${page}&limit=10&status=${status}`)
  setRequests(response.data.data)
  setMetadata(response.data.metadata)
}

// Tabs: All | Pending | Approved | Rejected
<Tabs>
  <Tab onClick={() => setFilter('')}>Tất cả</Tab>
  <Tab onClick={() => setFilter('PENDING')}>Chờ duyệt</Tab>
  <Tab onClick={() => setFilter('APPROVED')}>Đã duyệt</Tab>
  <Tab onClick={() => setFilter('REJECTED')}>Đã từ chối</Tab>
</Tabs>
```

### 5. Error handling:

```typescript
const submitRequest = async (data) => {
  try {
    const response = await axios.post('/seller-requests', data)
    toast.success(response.data.message)
    // Redirect or update UI
  } catch (error) {
    if (error.response?.status === 400) {
      const message = error.response.data.message[0]?.message

      if (message.includes('đã gửi yêu cầu')) {
        toast.error('Bạn đã gửi yêu cầu trước đó, vui lòng chờ admin duyệt')
      } else if (message.includes('đã là seller')) {
        toast.error('Bạn đã là seller rồi')
        // Redirect to seller dashboard
      }
    }
  }
}
```
