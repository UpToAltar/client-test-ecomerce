# Stage 1: Build the application
# Sử dụng một phiên bản Node.js cụ thể. Nên dùng các phiên bản LTS.
# Sử dụng alpine cho kích thước image nhỏ hơn.
FROM node:18-alpine AS builder

# Đặt thư mục làm việc bên trong container
WORKDIR /app

# Copy package.json, package-lock.json, và schema.prisma trước
# Cần schema.prisma để chạy prisma generate
COPY package.json package-lock.json ./
COPY prisma/schema.prisma ./prisma/

# Cài đặt các dependencies. Sử dụng 'npm ci' để đảm bảo tính tái lập và tốc độ.
RUN npm ci

# Generate Prisma Client
# Điều này sẽ tạo ra các file cần thiết cho Prisma Client dựa trên schema.prisma
RUN npm run generate # Đảm bảo bạn có script "generate" trong package.json cho prisma

# Copy toàn bộ mã nguồn còn lại của ứng dụng
COPY . .

# Build ứng dụng NestJS
# NestJS CLI sẽ build ứng dụng vào thư mục 'dist'.
RUN npm run build

# Stage 2: Production image
# Sử dụng một image Node.js nhẹ cho production. Alpine thường là nhỏ nhất.
FROM node:18-alpine AS runner

# Đặt thư mục làm việc
WORKDIR /app

# === BẮT ĐẦU THAY ĐỔI ===
# Cài đặt các gói cần thiết cho module crypto và các dependency khác của Node.js trong môi trường Alpine
# Các gói này thường cần thiết cho các module tích hợp của Node.js khi chạy trên Alpine.
# ĐÃ LOẠI BỎ 'pkg-config' VÌ KHÔNG TÌM THẤY TRONG KHO LƯU TRỮ ALPINE HIỆN TẠI
RUN apk add --no-cache \
    python3 \
    make \
    g++
# === KẾT THÚC THAY ĐỔI ===


# Copy chỉ các file cần thiết từ stage builder:
# 1. node_modules (đã cài ở stage builder)
# 2. Thư mục dist (mã ứng dụng đã biên dịch)
# 3. Thư mục prisma/ (chứa các file được tạo ra bởi 'prisma generate')
# 4. package.json (cần cho npm start)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./

# Nếu ứng dụng NestJS của bạn sử dụng static assets hoặc các file khác không nằm trong 'dist',
# hãy copy chúng ở đây. Ví dụ:
# COPY --from=builder /app/public ./public

# Khai báo port mà ứng dụng NestJS của bạn lắng nghe
# Port mặc định cho NestJS là 3000. Thay đổi nếu bạn cấu hình khác.
EXPOSE 3000

# Lệnh để chạy ứng dụng
# Sử dụng 'node dist/main.js' trực tiếp là cách đơn giản để chạy ứng dụng đã build.
CMD ["node", "dist/main.js"]
