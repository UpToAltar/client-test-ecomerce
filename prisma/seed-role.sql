-- Seed data for Role
-- 3 roles: ADMIN, CLIENT, SELLER

INSERT INTO "Role" ("id", "name", "description", "isActive", "createdAt", "updatedAt") VALUES
('role-001', 'ADMIN',  'Quản trị viên hệ thống, có toàn quyền quản lý',           true, NOW(), NOW()),
('role-002', 'CLIENT', 'Khách hàng, có quyền mua hàng và quản lý đơn hàng cá nhân', true, NOW(), NOW()),
('role-003', 'SELLER', 'Người bán hàng, có quyền quản lý sản phẩm và đơn hàng',    true, NOW(), NOW());
