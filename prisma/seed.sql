-- Seed data for DATN_api
-- Tables: Brand, Category, Product, SKU, Address, ProductSKUSnapshot
-- Assumes a User with id 'user-001' already exists (createdById references)

-- ============================================================
-- 1. BRAND
-- ============================================================
INSERT INTO "Brand" ("id", "name", "logo", "createdById", "createdAt", "updatedAt") VALUES
('brand-001', 'Apple',   'https://example.com/logos/apple.png',   'user-001', NOW(), NOW()),
('brand-002', 'Samsung', 'https://example.com/logos/samsung.png', 'user-001', NOW(), NOW()),
('brand-003', 'Sony',    'https://example.com/logos/sony.png',    'user-001', NOW(), NOW()),
('brand-004', 'Nike',    'https://example.com/logos/nike.png',    'user-001', NOW(), NOW()),
('brand-005', 'Adidas',  'https://example.com/logos/adidas.png',  'user-001', NOW(), NOW());

-- ============================================================
-- 2. CATEGORY
-- ============================================================
INSERT INTO "Category" ("id", "name", "originalName", "logo", "parentCategoryId", "createdById", "createdAt", "updatedAt") VALUES
('cat-001', 'Điện thoại',       'Điện thoại',       'https://example.com/cat/phone.png',       NULL,      'user-001', NOW(), NOW()),
('cat-002', 'Laptop',           'Laptop',           'https://example.com/cat/laptop.png',       NULL,      'user-001', NOW(), NOW()),
('cat-003', 'Phụ kiện',         'Phụ kiện',         'https://example.com/cat/accessory.png',    NULL,      'user-001', NOW(), NOW()),
('cat-004', 'Tai nghe',         'Tai nghe',         'https://example.com/cat/headphone.png',    'cat-003', 'user-001', NOW(), NOW()),
('cat-005', 'Thời trang',       'Thời trang',       'https://example.com/cat/fashion.png',      NULL,      'user-001', NOW(), NOW()),
('cat-006', 'Giày dép',         'Giày dép',         'https://example.com/cat/shoes.png',        'cat-005', 'user-001', NOW(), NOW()),
('cat-007', 'Đồng hồ',         'Đồng hồ',         'https://example.com/cat/watch.png',        'cat-003', 'user-001', NOW(), NOW()),
('cat-008', 'Máy tính bảng',    'Máy tính bảng',    'https://example.com/cat/tablet.png',       NULL,      'user-001', NOW(), NOW()),
('cat-009', 'Ốp lưng',         'Ốp lưng',         'https://example.com/cat/case.png',         'cat-003', 'user-001', NOW(), NOW()),
('cat-010', 'Quần áo nam',     'Quần áo nam',     'https://example.com/cat/menclothing.png',  'cat-005', 'user-001', NOW(), NOW());

-- ============================================================
-- 3. PRODUCT
-- ============================================================
INSERT INTO "Product" ("id", "name", "description", "basePrice", "virtualPrice", "brandId", "categoryId", "images", "variants", "createdById", "publishedAt", "createdAt", "updatedAt") VALUES
('prod-001', 'iPhone 15 Pro Max', 'Điện thoại Apple iPhone 15 Pro Max chính hãng', 29990000, 34990000, 'brand-001', 'cat-001',
 ARRAY['https://example.com/img/iphone15-1.jpg','https://example.com/img/iphone15-2.jpg'],
 '[{"name":"Màu sắc","options":["Titan Đen","Titan Trắng","Titan Xanh"]},{"name":"Dung lượng","options":["256GB","512GB","1TB"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-002', 'Samsung Galaxy S24 Ultra', 'Samsung Galaxy S24 Ultra 5G', 27990000, 31990000, 'brand-002', 'cat-001',
 ARRAY['https://example.com/img/s24-1.jpg','https://example.com/img/s24-2.jpg'],
 '[{"name":"Màu sắc","options":["Đen","Tím","Vàng"]},{"name":"Dung lượng","options":["256GB","512GB"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-003', 'MacBook Pro 14 M3', 'Apple MacBook Pro 14 inch chip M3 Pro', 49990000, 54990000, 'brand-001', 'cat-002',
 ARRAY['https://example.com/img/macbook14-1.jpg'],
 '[{"name":"Màu sắc","options":["Space Black","Silver"]},{"name":"RAM","options":["18GB","36GB"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-004', 'Sony WH-1000XM5', 'Tai nghe chống ồn Sony WH-1000XM5', 7490000, 8990000, 'brand-003', 'cat-004',
 ARRAY['https://example.com/img/sony-xm5-1.jpg','https://example.com/img/sony-xm5-2.jpg'],
 '[{"name":"Màu sắc","options":["Đen","Bạc","Xanh"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-005', 'Nike Air Max 90', 'Giày Nike Air Max 90 chính hãng', 3290000, 3990000, 'brand-004', 'cat-006',
 ARRAY['https://example.com/img/airmax90-1.jpg'],
 '[{"name":"Màu sắc","options":["Trắng","Đen"]},{"name":"Size","options":["40","41","42","43"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-006', 'Adidas Ultraboost 23', 'Giày chạy bộ Adidas Ultraboost 23', 4290000, 4990000, 'brand-005', 'cat-006',
 ARRAY['https://example.com/img/ultraboost-1.jpg'],
 '[{"name":"Màu sắc","options":["Đen","Xám"]},{"name":"Size","options":["40","41","42","43"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-007', 'iPad Pro M2 11 inch', 'Apple iPad Pro M2 chip 11 inch', 22990000, 25990000, 'brand-001', 'cat-008',
 ARRAY['https://example.com/img/ipadpro-1.jpg'],
 '[{"name":"Màu sắc","options":["Space Gray","Silver"]},{"name":"Dung lượng","options":["128GB","256GB","512GB"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-008', 'Samsung Galaxy Tab S9', 'Máy tính bảng Samsung Galaxy Tab S9', 18990000, 21990000, 'brand-002', 'cat-008',
 ARRAY['https://example.com/img/tabs9-1.jpg'],
 '[{"name":"Màu sắc","options":["Graphite","Beige"]},{"name":"Dung lượng","options":["128GB","256GB"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-009', 'Apple Watch Series 9', 'Đồng hồ thông minh Apple Watch Series 9', 10990000, 12990000, 'brand-001', 'cat-007',
 ARRAY['https://example.com/img/applewatch9-1.jpg'],
 '[{"name":"Kích thước","options":["41mm","45mm"]},{"name":"Màu sắc","options":["Midnight","Starlight","Red"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW()),

('prod-010', 'Ốp lưng MagSafe iPhone 15', 'Ốp lưng MagSafe chính hãng Apple cho iPhone 15 series', 1290000, 1490000, 'brand-001', 'cat-009',
 ARRAY['https://example.com/img/magsafe-case-1.jpg'],
 '[{"name":"Màu sắc","options":["Đen","Xanh","Hồng","Trắng"]}]'::jsonb,
 'user-001', NOW(), NOW(), NOW());

-- ============================================================
-- 4. SKU
-- ============================================================
INSERT INTO "SKU" ("id", "value", "price", "stock", "image", "productId", "createdById", "createdAt", "updatedAt") VALUES
-- iPhone 15 Pro Max SKUs
('sku-001', 'Titan Đen - 256GB',  29990000, 50, 'https://example.com/img/iphone15-black.jpg',  'prod-001', 'user-001', NOW(), NOW()),
('sku-002', 'Titan Trắng - 256GB', 29990000, 40, 'https://example.com/img/iphone15-white.jpg',  'prod-001', 'user-001', NOW(), NOW()),
('sku-003', 'Titan Đen - 512GB',  34990000, 30, 'https://example.com/img/iphone15-black.jpg',  'prod-001', 'user-001', NOW(), NOW()),
('sku-004', 'Titan Xanh - 1TB',   41990000, 15, 'https://example.com/img/iphone15-blue.jpg',   'prod-001', 'user-001', NOW(), NOW()),

-- Samsung Galaxy S24 Ultra SKUs
('sku-005', 'Đen - 256GB',  27990000, 60, 'https://example.com/img/s24-black.jpg',  'prod-002', 'user-001', NOW(), NOW()),
('sku-006', 'Tím - 256GB',  27990000, 35, 'https://example.com/img/s24-purple.jpg', 'prod-002', 'user-001', NOW(), NOW()),
('sku-007', 'Vàng - 512GB', 31990000, 25, 'https://example.com/img/s24-gold.jpg',   'prod-002', 'user-001', NOW(), NOW()),

-- MacBook Pro 14 M3 SKUs
('sku-008', 'Space Black - 18GB', 49990000, 20, 'https://example.com/img/macbook-black.jpg',  'prod-003', 'user-001', NOW(), NOW()),
('sku-009', 'Silver - 36GB',      59990000, 10, 'https://example.com/img/macbook-silver.jpg', 'prod-003', 'user-001', NOW(), NOW()),

-- Sony WH-1000XM5 SKUs
('sku-010', 'Đen',  7490000, 80, 'https://example.com/img/sony-xm5-black.jpg',  'prod-004', 'user-001', NOW(), NOW()),
('sku-011', 'Bạc',  7490000, 45, 'https://example.com/img/sony-xm5-silver.jpg', 'prod-004', 'user-001', NOW(), NOW()),
('sku-012', 'Xanh', 7990000, 30, 'https://example.com/img/sony-xm5-blue.jpg',   'prod-004', 'user-001', NOW(), NOW()),

-- Nike Air Max 90 SKUs
('sku-013', 'Trắng - 41', 3290000, 25, 'https://example.com/img/airmax90-white.jpg', 'prod-005', 'user-001', NOW(), NOW()),
('sku-014', 'Đen - 42',   3290000, 30, 'https://example.com/img/airmax90-black.jpg', 'prod-005', 'user-001', NOW(), NOW()),
('sku-015', 'Trắng - 43', 3290000, 20, 'https://example.com/img/airmax90-white.jpg', 'prod-005', 'user-001', NOW(), NOW()),

-- Adidas Ultraboost 23 SKUs
('sku-016', 'Đen - 41',  4290000, 35, 'https://example.com/img/ultraboost-black.jpg', 'prod-006', 'user-001', NOW(), NOW()),
('sku-017', 'Xám - 42',  4290000, 28, 'https://example.com/img/ultraboost-gray.jpg',  'prod-006', 'user-001', NOW(), NOW()),

-- iPad Pro M2 SKUs
('sku-018', 'Space Gray - 128GB', 22990000, 40, 'https://example.com/img/ipadpro-gray.jpg',   'prod-007', 'user-001', NOW(), NOW()),
('sku-019', 'Silver - 256GB',     25990000, 25, 'https://example.com/img/ipadpro-silver.jpg', 'prod-007', 'user-001', NOW(), NOW()),
('sku-020', 'Space Gray - 512GB', 30990000, 15, 'https://example.com/img/ipadpro-gray.jpg',   'prod-007', 'user-001', NOW(), NOW()),

-- Samsung Galaxy Tab S9 SKUs
('sku-021', 'Graphite - 128GB', 18990000, 30, 'https://example.com/img/tabs9-graphite.jpg', 'prod-008', 'user-001', NOW(), NOW()),
('sku-022', 'Beige - 256GB',   21990000, 20, 'https://example.com/img/tabs9-beige.jpg',    'prod-008', 'user-001', NOW(), NOW()),

-- Apple Watch Series 9 SKUs
('sku-023', '41mm - Midnight',  10990000, 50, 'https://example.com/img/watch9-midnight.jpg',  'prod-009', 'user-001', NOW(), NOW()),
('sku-024', '45mm - Starlight', 12490000, 35, 'https://example.com/img/watch9-starlight.jpg', 'prod-009', 'user-001', NOW(), NOW()),
('sku-025', '45mm - Red',       12490000, 20, 'https://example.com/img/watch9-red.jpg',       'prod-009', 'user-001', NOW(), NOW()),

-- Ốp lưng MagSafe SKUs
('sku-026', 'Đen',   1290000, 100, 'https://example.com/img/case-black.jpg', 'prod-010', 'user-001', NOW(), NOW()),
('sku-027', 'Xanh',  1290000, 80,  'https://example.com/img/case-blue.jpg',  'prod-010', 'user-001', NOW(), NOW()),
('sku-028', 'Hồng',  1290000, 70,  'https://example.com/img/case-pink.jpg',  'prod-010', 'user-001', NOW(), NOW()),
('sku-029', 'Trắng', 1290000, 90,  'https://example.com/img/case-white.jpg', 'prod-010', 'user-001', NOW(), NOW());

-- ============================================================
-- 5. ADDRESS
-- ============================================================
INSERT INTO "Address" ("id", "name", "recipient", "phoneNumber", "province", "district", "ward", "provinceId", "districtId", "wardCode", "street", "addressType", "createdById", "createdAt", "updatedAt") VALUES
('addr-001', 'Nhà riêng',    'Nguyễn Văn A', '0901234567', 'Hồ Chí Minh', 'Quận 1',      'Phường Bến Nghé',     202, 1442, '20308', '123 Nguyễn Huệ',       'HOME',   'user-001', NOW(), NOW()),
('addr-002', 'Văn phòng',    'Nguyễn Văn A', '0901234567', 'Hồ Chí Minh', 'Quận 3',      'Phường 6',            202, 1444, '20407', '456 Võ Văn Tần',       'OFFICE', 'user-001', NOW(), NOW()),
('addr-003', 'Nhà ba mẹ',    'Trần Thị B',   '0912345678', 'Hà Nội',      'Quận Hoàn Kiếm', 'Phường Hàng Bạc',  201, 1489, '10112', '78 Hàng Đào',          'HOME',   'user-001', NOW(), NOW()),
('addr-004', 'Công ty',      'Lê Văn C',     '0923456789', 'Đà Nẵng',     'Quận Hải Châu',  'Phường Thạch Thang', 203, 1527, '30101', '99 Bạch Đằng',         'OFFICE', 'user-001', NOW(), NOW()),
('addr-005', 'Nhà trọ',      'Phạm Thị D',   '0934567890', 'Hồ Chí Minh', 'Quận Bình Thạnh','Phường 25',         202, 1451, '20702', '15 Điện Biên Phủ',     'OTHER',  'user-001', NOW(), NOW()),
('addr-006', 'Nhà riêng HN', 'Hoàng Văn E',  '0945678901', 'Hà Nội',      'Quận Cầu Giấy', 'Phường Dịch Vọng',   201, 1482, '10801', '200 Xuân Thủy',        'HOME',   'user-001', NOW(), NOW()),
('addr-007', 'Nhà bạn',      'Vũ Thị F',     '0956789012', 'Hồ Chí Minh', 'Quận 7',      'Phường Tân Phong',    202, 1448, '21204', '88 Nguyễn Lương Bằng', 'HOME',   'user-001', NOW(), NOW()),
('addr-008', 'VP Đà Nẵng',   'Đỗ Văn G',     '0967890123', 'Đà Nẵng',     'Quận Thanh Khê','Phường Tam Thuận',   203, 1528, '30205', '55 Ông Ích Khiêm',     'OFFICE', 'user-001', NOW(), NOW()),
('addr-009', 'Nhà cũ',       'Ngô Thị H',    '0978901234', 'Cần Thơ',     'Quận Ninh Kiều','Phường An Hòa',      204, 1566, '40103', '10 Trần Hưng Đạo',     'HOME',   'user-001', NOW(), NOW()),
('addr-010', 'Nhà mới',      'Bùi Văn I',    '0989012345', 'Hải Phòng',   'Quận Ngô Quyền','Phường Máy Chai',    205, 1530, '50201', '33 Lạch Tray',         'HOME',   'user-001', NOW(), NOW());

-- ============================================================
-- 6. PRODUCT SKU SNAPSHOT
-- ============================================================
INSERT INTO "ProductSKUSnapshot" ("id", "productName", "skuPrice", "image", "skuValue", "skuId", "productId", "quantity", "createdAt") VALUES
('snap-001', 'iPhone 15 Pro Max',       29990000, 'https://example.com/img/iphone15-black.jpg',    'Titan Đen - 256GB',    'sku-001', 'prod-001', 2, NOW()),
('snap-002', 'iPhone 15 Pro Max',       34990000, 'https://example.com/img/iphone15-black.jpg',    'Titan Đen - 512GB',    'sku-003', 'prod-001', 1, NOW()),
('snap-003', 'Samsung Galaxy S24 Ultra', 27990000, 'https://example.com/img/s24-black.jpg',        'Đen - 256GB',          'sku-005', 'prod-002', 1, NOW()),
('snap-004', 'Samsung Galaxy S24 Ultra', 31990000, 'https://example.com/img/s24-gold.jpg',         'Vàng - 512GB',         'sku-007', 'prod-002', 1, NOW()),
('snap-005', 'MacBook Pro 14 M3',        49990000, 'https://example.com/img/macbook-black.jpg',    'Space Black - 18GB',   'sku-008', 'prod-003', 1, NOW()),
('snap-006', 'Sony WH-1000XM5',          7490000,  'https://example.com/img/sony-xm5-black.jpg',  'Đen',                  'sku-010', 'prod-004', 2, NOW()),
('snap-007', 'Nike Air Max 90',           3290000,  'https://example.com/img/airmax90-white.jpg',  'Trắng - 41',           'sku-013', 'prod-005', 1, NOW()),
('snap-008', 'Adidas Ultraboost 23',      4290000,  'https://example.com/img/ultraboost-black.jpg','Đen - 41',             'sku-016', 'prod-006', 1, NOW()),
('snap-009', 'iPad Pro M2 11 inch',      22990000, 'https://example.com/img/ipadpro-gray.jpg',     'Space Gray - 128GB',   'sku-018', 'prod-007', 1, NOW()),
('snap-010', 'Apple Watch Series 9',     10990000, 'https://example.com/img/watch9-midnight.jpg',   '41mm - Midnight',      'sku-023', 'prod-009', 1, NOW()),
('snap-011', 'Ốp lưng MagSafe iPhone 15', 1290000, 'https://example.com/img/case-black.jpg',      'Đen',                  'sku-026', 'prod-010', 3, NOW()),
('snap-012', 'Samsung Galaxy Tab S9',    18990000, 'https://example.com/img/tabs9-graphite.jpg',    'Graphite - 128GB',     'sku-021', 'prod-008', 1, NOW());
