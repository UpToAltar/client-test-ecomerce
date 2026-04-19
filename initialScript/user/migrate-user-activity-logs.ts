// initialScript/user/migrate-user-activity-logs.ts

import { PrismaClient, ActivityType } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import csv from 'csv-parser'

// Khởi tạo Prisma Client
const prisma = new PrismaClient()

// --- ĐỊNH NGHĨA ĐƯỜNG DẪN VÀ HẰNG SỐ ---
const dataDir = path.join(process.cwd(), 'initialScript', 'product', 'data')
const userActivityLogsFile = path.join(dataDir, 'user_activity_logs.csv')
const BATCH_SIZE = 1000 // Xử lý 1000 activity logs mỗi lần

interface UserActivityLogRow {
  event_time: string
  event_type: string
  product_id: string
  user_id: string
  product_db_id: string
}

// Map event types từ CSV sang ActivityType enum
const EVENT_TYPE_MAP: Record<string, ActivityType> = {
  view: ActivityType.VIEW_PRODUCT,
  cart: ActivityType.ADD_TO_CART,
  remove_from_cart: ActivityType.REMOVE_FROM_CART,
  purchase: ActivityType.CREATE_ORDER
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

async function migrateUserActivityLogs() {
  console.log('🚀 Bắt đầu quá trình migration UserActivityLog từ user_activity_logs.csv...')

  // Đọc file CSV
  console.log('📖 Đang đọc file user_activity_logs.csv...')
  const activityLogsFromCsv = await readCsvFile<UserActivityLogRow>(userActivityLogsFile)
  console.log(`✅ Đã đọc ${activityLogsFromCsv.length} dòng từ file CSV.`)

  // Lọc các dòng hợp lệ và có userId, productId
  console.log('🔍 Đang lọc và validate dữ liệu...')
  const validActivityLogs = activityLogsFromCsv.filter((log) => {
    if (!log.user_id || !log.product_db_id || !log.event_type || !log.event_time) {
      return false
    }
    if (!EVENT_TYPE_MAP[log.event_type]) {
      console.warn(`⚠️  Bỏ qua event type không hợp lệ: ${log.event_type}`)
      return false
    }
    return true
  })

  console.log(`✅ Có ${validActivityLogs.length} activity logs hợp lệ.`)
  console.log(`   Đã loại bỏ ${activityLogsFromCsv.length - validActivityLogs.length} dòng không hợp lệ.`)

  if (validActivityLogs.length === 0) {
    console.log('⚠️  Không có dữ liệu hợp lệ để import.')
    return
  }

  // Kiểm tra xem có cần xóa dữ liệu cũ không
  const existingCount = await prisma.userActivityLog.count()
  if (existingCount > 0) {
    console.log(`⚠️  Đã có ${existingCount} activity logs trong database.`)
    console.log('🔥 Đang xóa dữ liệu cũ...')
    await prisma.userActivityLog.deleteMany()
    console.log('✅ Dữ liệu cũ đã được xóa.')
  }

  // Lấy danh sách user IDs và product IDs để verify
  console.log('🔍 Đang kiểm tra users và products tồn tại...')
  const uniqueUserIds = [...new Set(validActivityLogs.map((log) => log.user_id))]
  const uniqueProductIds = [...new Set(validActivityLogs.map((log) => log.product_db_id))]

  const existingUsers = await prisma.user.findMany({
    where: { id: { in: uniqueUserIds } },
    select: { id: true }
  })

  const existingProducts = await prisma.product.findMany({
    where: { id: { in: uniqueProductIds } },
    select: { id: true }
  })

  const existingUserIdsSet = new Set(existingUsers.map((u) => u.id))
  const existingProductIdsSet = new Set(existingProducts.map((p) => p.id))

  console.log(`📊 Thống kê:`)
  console.log(`   - Unique users trong CSV: ${uniqueUserIds.length}`)
  console.log(`   - Users tồn tại trong DB: ${existingUsers.length}`)
  console.log(`   - Unique products trong CSV: ${uniqueProductIds.length}`)
  console.log(`   - Products tồn tại trong DB: ${existingProducts.length}`)

  // Lọc lại chỉ lấy những logs có user và product tồn tại
  const logsToImport = validActivityLogs.filter((log) => {
    return existingUserIdsSet.has(log.user_id) && existingProductIdsSet.has(log.product_db_id)
  })

  console.log(`✅ Có ${logsToImport.length} activity logs có thể import (có user và product tồn tại).`)

  if (logsToImport.length < validActivityLogs.length) {
    console.log(
      `⚠️  Đã loại bỏ ${validActivityLogs.length - logsToImport.length} logs do user hoặc product không tồn tại.`
    )
  }

  if (logsToImport.length === 0) {
    console.log('⚠️  Không có activity log nào có thể import.')
    return
  }

  console.log(`\n🔨 Bắt đầu import ${logsToImport.length} activity logs theo từng batch...`)

  let importedCount = 0
  const totalBatches = Math.ceil(logsToImport.length / BATCH_SIZE)

  for (let i = 0; i < logsToImport.length; i += BATCH_SIZE) {
    const batch = logsToImport.slice(i, i + BATCH_SIZE)
    const batchNumber = Math.floor(i / BATCH_SIZE) + 1

    console.log(`\n--- 🔄 Đang xử lý Batch #${batchNumber}/${totalBatches} (${batch.length} logs) ---`)

    const createPromises = batch.map((log) => {
      return prisma.userActivityLog.create({
        data: {
          userId: log.user_id,
          activityType: EVENT_TYPE_MAP[log.event_type],
          productId: log.product_db_id,
          createdAt: new Date(log.event_time)
        }
      })
    })

    try {
      await prisma.$transaction(createPromises)
      importedCount += batch.length
      console.log(`✅ Batch #${batchNumber} đã được import thành công (${importedCount}/${logsToImport.length})`)

      // Hiển thị tiến độ phần trăm
      const progress = ((importedCount / logsToImport.length) * 100).toFixed(2)
      console.log(`   📈 Tiến độ: ${progress}%`)
    } catch (error) {
      console.error(`❌ Lỗi khi import Batch #${batchNumber}:`, error)
      throw error
    }
  }

  console.log(`\n✅ Đã import thành công ${importedCount} activity logs!`)

  // Thống kê theo loại activity
  console.log('\n📊 Thống kê theo loại activity:')
  const activityStats = await prisma.userActivityLog.groupBy({
    by: ['activityType'],
    _count: {
      activityType: true
    }
  })

  activityStats.forEach((stat) => {
    console.log(`   - ${stat.activityType}: ${stat._count.activityType} logs`)
  })
}

// Chạy hàm chính và đảm bảo ngắt kết nối Prisma
main()
  .then(async () => {
    console.log('\n🎉 Quá trình migration UserActivityLog đã hoàn tất!')
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('\n❌ Đã xảy ra lỗi nghiêm trọng trong quá trình migration:', e)
    await prisma.$disconnect()
    process.exit(1)
  })

// Hàm main chỉ để gọi migrateUserActivityLogs
async function main() {
  await migrateUserActivityLogs()
}
