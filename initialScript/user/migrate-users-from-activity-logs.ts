// initialScript/user/migrate-users-from-activity-logs.ts

import { PrismaClient, UserStatus } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import csv from 'csv-parser'

// Khởi tạo Prisma Client
const prisma = new PrismaClient()

// --- ĐỊNH NGHĨA ĐƯỜNG DẪN VÀ HẰNG SỐ ---
const dataDir = path.join(process.cwd(), 'initialScript', 'product', 'data')
const userActivityLogsFile = path.join(dataDir, 'user_activity_logs.csv')
const BATCH_SIZE = 100 // Xử lý 100 users mỗi lần

// Hằng số theo yêu cầu
const ROLE_ID = 'baa780f5-dd6c-4d28-bb95-bc5b07ec0b93'
const PASSWORD_HASH = '$2b$10$Pb9SbSEqqwzTnhbdo1jTN.1NlE4BrXCJ/zhBpWL24yNgXK5tQlfJm'
const PHONE_NUMBER = '123456789'

interface UserActivityLogRow {
  event_time: string
  event_type: string
  product_id: string
  user_id: string
  product_db_id: string
}

interface UserData {
  userId: string
  firstEventTime: Date
  lastEventTime: Date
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

async function migrateUsers() {
  console.log('🚀 Bắt đầu quá trình migration users từ user_activity_logs.csv...')

  // Đọc file CSV
  console.log('📖 Đang đọc file user_activity_logs.csv...')
  const activityLogs = await readCsvFile<UserActivityLogRow>(userActivityLogsFile)
  console.log(`✅ Đã đọc ${activityLogs.length} dòng từ file CSV.`)

  // Tạo map để lưu thông tin user (userId -> userData)
  const userMap = new Map<string, UserData>()

  console.log('🔍 Đang phân tích dữ liệu để lấy danh sách user duy nhất...')
  activityLogs.forEach((log) => {
    const userId = log.user_id
    const eventTime = new Date(log.event_time)

    if (userMap.has(userId)) {
      const userData = userMap.get(userId)!
      // Cập nhật first và last event time
      if (eventTime < userData.firstEventTime) {
        userData.firstEventTime = eventTime
      }
      if (eventTime > userData.lastEventTime) {
        userData.lastEventTime = eventTime
      }
    } else {
      userMap.set(userId, {
        userId,
        firstEventTime: eventTime,
        lastEventTime: eventTime
      })
    }
  })

  const uniqueUsers = Array.from(userMap.values())
  console.log(`✅ Tìm thấy ${uniqueUsers.length} user duy nhất.`)

  // Kiểm tra role có tồn tại không
  console.log('🔍 Đang kiểm tra role ID...')
  const role = await prisma.role.findUnique({
    where: { id: ROLE_ID }
  })

  if (!role) {
    throw new Error(`❌ Không tìm thấy role với ID: ${ROLE_ID}`)
  }
  console.log(`✅ Role tìm thấy: ${role.name}`)

  // Lấy danh sách user đã tồn tại
  console.log('🔍 Đang kiểm tra user đã tồn tại trong database...')
  const existingUsers = await prisma.user.findMany({
    where: {
      id: {
        in: uniqueUsers.map((u) => u.userId)
      }
    },
    select: { id: true }
  })

  const existingUserIds = new Set(existingUsers.map((u) => u.id))
  const usersToCreate = uniqueUsers.filter((u) => !existingUserIds.has(u.userId))

  console.log(`📊 Tổng quan:`)
  console.log(`   - User đã tồn tại: ${existingUserIds.size}`)
  console.log(`   - User cần tạo mới: ${usersToCreate.length}`)

  if (usersToCreate.length === 0) {
    console.log('✅ Không có user mới cần tạo.')
    return
  }

  console.log(`\n🔨 Bắt đầu tạo ${usersToCreate.length} user theo từng batch...`)

  let createdCount = 0
  for (let i = 0; i < usersToCreate.length; i += BATCH_SIZE) {
    const batch = usersToCreate.slice(i, i + BATCH_SIZE)
    const batchNumber = Math.floor(i / BATCH_SIZE) + 1
    const totalBatches = Math.ceil(usersToCreate.length / BATCH_SIZE)

    console.log(`\n--- 🔄 Đang xử lý Batch #${batchNumber}/${totalBatches} (${batch.length} users) ---`)

    const createPromises = batch.map((userData) => {
      return prisma.user.create({
        data: {
          id: userData.userId,
          email: `usermigration+${userData.userId}@gmail.com`,
          name: `User ${userData.userId.slice(-8)}`, // Lấy 8 ký tự cuối của userId
          password: PASSWORD_HASH,
          phoneNumber: PHONE_NUMBER,
          status: UserStatus.ACTIVE,
          roleId: ROLE_ID,
          createdAt: userData.firstEventTime,
          updatedAt: userData.lastEventTime
        }
      })
    })

    try {
      await prisma.$transaction(createPromises)
      createdCount += batch.length
      console.log(`✅ Batch #${batchNumber} đã được tạo thành công (${createdCount}/${usersToCreate.length})`)
    } catch (error) {
      console.error(`❌ Lỗi khi tạo Batch #${batchNumber}:`, error)
      throw error
    }
  }

  console.log(`\n✅ Đã tạo thành công ${createdCount} users mới!`)
}

// Chạy hàm chính và đảm bảo ngắt kết nối Prisma
main()
  .then(async () => {
    console.log('\n🎉 Quá trình migration users đã hoàn tất!')
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('\n❌ Đã xảy ra lỗi nghiêm trọng trong quá trình migration:', e)
    await prisma.$disconnect()
    process.exit(1)
  })

// Hàm main chỉ để gọi migrateUsers
async function main() {
  await migrateUsers()
}
