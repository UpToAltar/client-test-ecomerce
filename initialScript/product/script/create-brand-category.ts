import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import csv from 'csv-parser'
import { faker } from '@faker-js/faker'

// Khởi tạo Prisma Client
const prisma = new PrismaClient()

// --- ĐỊNH NGHĨA ĐƯỜNG DẪN ---
const dataDir = path.join(process.cwd(), 'initialScript', 'product', 'data')
const brandsFile = path.join(dataDir, 'brands_master.csv')
const categoriesFile = path.join(dataDir, 'categories_master.csv')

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

// --- HÀM CHÍNH ĐỂ SEED DỮ LIỆU ---
async function main() {
  console.log('🚀 Bắt đầu quá trình seed dữ liệu cho Brand và Category...')

  // --- SEED BRANDS ---
  console.log('\n--- Đang xử lý Brands ---')
  const brands = await readCsvFile<{ _id: string; name: string }>(brandsFile)

  // Chuyển đổi dữ liệu từ CSV sang định dạng của Prisma
  const brandData = brands.map((brand) => ({
    id: brand._id,
    name: brand.name,
    logo: faker.image.urlLoremFlickr({ category: 'logo' }) // Thêm logo giả lập
  }))

  // Dùng createMany để import hàng loạt cho hiệu quả
  const brandResult = await prisma.brand.createMany({
    data: brandData,
    skipDuplicates: true // Bỏ qua nếu brand đã tồn tại (dựa trên primary key 'id')
  })
  console.log(`✅ Đã import thành công ${brandResult.count} brand.`)

  // --- SEED CATEGORIES ---
  console.log('\n--- Đang xử lý Categories ---')
  const categories = await readCsvFile<{ _id: string; parentId: string; name: string }>(categoriesFile)

  // Chuyển đổi dữ liệu từ CSV sang định dạng của Prisma
  const categoryData = categories.map((cat) => ({
    id: cat._id,
    parentCategoryId: cat.parentId || null, // Chuyển chuỗi rỗng thành null
    name: cat.name,
    logo: faker.image.urlLoremFlickr({ category: 'abstract' }) // Thêm logo giả lập
  }))

  // Do Category có thể có quan hệ tự tham chiếu (cha-con),
  // chúng ta cần import các category cha (không có parentId) trước.
  const parentCategories = categoryData.filter((c) => c.parentCategoryId === null)
  const childCategories = categoryData.filter((c) => c.parentCategoryId !== null)

  console.log(`Đang import ${parentCategories.length} category cha...`)
  await prisma.category.createMany({
    data: parentCategories,
    skipDuplicates: true
  })

  console.log(`Đang import ${childCategories.length} category con...`)
  await prisma.category.createMany({
    data: childCategories,
    skipDuplicates: true
  })

  console.log(`✅ Đã import thành công ${categoryData.length} category.`)
}

// Chạy hàm chính và đảm bảo ngắt kết nối Prisma
main()
  .then(async () => {
    console.log('\n🎉 Quá trình seed dữ liệu cơ bản đã hoàn tất!')
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('\n❌ Đã xảy ra lỗi trong quá trình seed:', e)
    await prisma.$disconnect()
    process.exit(1)
  })
