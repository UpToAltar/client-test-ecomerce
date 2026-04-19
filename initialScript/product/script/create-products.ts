// initialScript/seed/seed-products.ts

import { PrismaClient, Prisma } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import csv from 'csv-parser'

// Khởi tạo Prisma Client
const prisma = new PrismaClient()

// --- ĐỊNH NGHĨA ĐƯỜNG DẪN VÀ HẰNG SỐ ---
const dataDir = path.join(process.cwd(), 'initialScript', 'product', 'data')
const productsFile = path.join(dataDir, 'products_for_import.csv')
const BATCH_SIZE = 10 // Xử lý 10 sản phẩm mỗi lần để tránh quá tải bộ nhớ và timeout

interface ProductCsvRow {
  id: string // ID mới đã tạo, sẽ dùng để tham chiếu
  brandId: string
  images: string
  createdById: string
  createdAt: string
  updatedAt: string
  basePrice: string
  name: string
  publishedAt: string
  variants: string
  virtualPrice: string
  description: string
  // Sửa lại: Dữ liệu này đến từ file products_enriched_final, không phải products_for_import
  // Giả sử file for_import của bạn được tạo ra từ file enriched và có cột category_id
  category_id: string // ID của category con
  specifications?: string
}

// --- HÀM HỖ TRỢ ĐỌC CSV ---
function readCsvFile<T>(filePath: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = []
    if (!fs.existsSync(filePath)) {
      return reject(new Error(`File not found: ${filePath}`))
    }
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', reject)
  })
}

async function seedProducts() {
  console.log('🚀 Bắt đầu quá trình seed dữ liệu cho Products và SKUs (Quan hệ Một-Nhiều)...')

  const productsFromCsv = await readCsvFile<ProductCsvRow>(productsFile)
  console.log(`Đã đọc ${productsFromCsv.length} sản phẩm từ file CSV.`)

  console.log('🔥 Xóa dữ liệu Product và SKU cũ...')
  await prisma.$transaction([prisma.sKU.deleteMany(), prisma.product.deleteMany()])
  console.log('✅ Dữ liệu cũ đã được xóa.')

  console.log(`Bắt đầu import sản phẩm theo từng batch (mỗi batch ${BATCH_SIZE} sản phẩm)...`)
  for (let i = 0; i < productsFromCsv.length; i += BATCH_SIZE) {
    const batch = productsFromCsv.slice(i, i + BATCH_SIZE)
    const batchNumber = i / BATCH_SIZE + 1
    console.log(`--- 🔄 Đang xử lý Batch #${batchNumber} ---`)

    const createPromises = batch.map((product) => {
      const basePrice = parseInt(product.basePrice, 10)
      const virtualPrice = parseInt(product.virtualPrice, 10)
      const images = product.images
        .replace(/[{}]/g, '')
        .split(',')
        .filter((img) => img)

      // --- SỬA ĐỔI CHÍNH Ở ĐÂY ---
      // Logic category giờ đơn giản hơn rất nhiều
      const productData: Prisma.ProductCreateInput = {
        id: product.id,
        name: product.name,
        description: product.description,
        basePrice: isNaN(basePrice) ? 0 : basePrice,
        virtualPrice: isNaN(virtualPrice) ? 0 : virtualPrice,
        images: images,
        publishedAt: product.publishedAt ? new Date(product.publishedAt) : new Date(),
        variants: product.variants ? JSON.parse(product.variants) : Prisma.JsonNull,
        specifications: product.specifications ? JSON.parse(product.specifications) : Prisma.JsonNull,
        brand: {
          connect: { id: product.brandId }
        },
        createdBy: {
          connect: { id: product.createdById }
        },
        // Kết nối trực tiếp qua categoryId nếu có
        // Nếu không có category_id, nó sẽ được để là null (vì schema cho phép)
        ...(product.category_id &&
          product.category_id.trim() !== '' && {
            category: {
              connect: { id: product.category_id.trim() }
            }
          }),
        skus: {
          create: [
            {
              value: 'Black',
              price: isNaN(basePrice) ? 0 : basePrice,
              stock: Math.floor(Math.random() * 100) + 50,
              image: images[0] || '',
              createdBy: {
                connect: { id: product.createdById }
              }
            }
          ]
        }
      }

      return prisma.product.create({ data: productData })
    })

    try {
      await prisma.$transaction(createPromises)
      console.log(`✅ Batch #${batchNumber} đã được import thành công.`)
    } catch (error) {
      console.error(`❌ Lỗi khi import Batch #${batchNumber}:`, error)
      throw error
    }
  }
}

// Chạy hàm chính và đảm bảo ngắt kết nối Prisma
main()
  .then(async () => {
    console.log('\n🎉 Quá trình seed dữ liệu sản phẩm đã hoàn tất!')
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('\n❌ Đã xảy ra lỗi nghiêm trọng trong quá trình seed:', e)
    await prisma.$disconnect()
    process.exit(1)
  })

// Hàm main chỉ để gọi seedProducts
async function main() {
  await seedProducts()
}
