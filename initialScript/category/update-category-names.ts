// initialScript/category/update-category-names.ts

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Mapping category ID to new name
const categoryNameMapping: Record<string, string> = {
  '2144415926932472027': 'Tản nhiệt máy tính (Cooler)',
  '2144415924491387038': 'Bo mạch chủ (Mainboard)',
  '2144415925011480748': 'Hộp mực in (Cartridge)',
  '2144415922427789416': 'Card màn hình (VGA)',
  '2144415922981437560': 'Kính thực tế ảo (VR)',
  '2144415926697590997': 'Máy tính để bàn',
  '2144415923182764156': 'Máy dò Radar ô tô',
  '2144415924290060440': 'Máy xay sinh tố',
  '2144415935631458761': 'Dụng cụ hàn điện tử',
  '2144415935564349895': 'Găng tay bảo hộ',
  '2144415924222951574': 'Cảm biến lùi / Đỗ xe',
  '2144415927410622697': 'Lò vi sóng',
  '2144415922285183076': 'Máy quay phim',
  '2144415922360680550': 'Webcam',
  'af8105cf-a6b3-4a20-99f9-fe42146769aa': 'Máy tính & Laptop',
  '8ef71b94-4b8e-46be-b4ab-0078b07abe25': 'Xây dựng & Công trình',
  '0e7846b2-6cf0-4167-817c-c489e232d0fd': 'Điện tử & Kỹ thuật số',
  '2d5b2b51-d179-4568-b7b3-6e5bd62efa82': 'Ô tô & Xe máy',
  '49a30dd8-073f-489f-8e88-49967483cc59': 'Điện gia dụng',
  '3b6956f0-688c-417f-9c93-dece5979ebbb': 'Văn phòng phẩm',
  '56880d9f-8bda-4e8b-8569-0270ae0f3722': 'Trẻ em & Đồ chơi',
  '2d179ec7-2d12-406c-8c70-2122664a8513': 'Sân vườn & Nông nghiệp',
  '1a80dbb3-1ebc-40ba-b0d0-dde03d03a692': 'Thời trang & Phụ kiện',
  '8e2e4cce-0cae-4bb5-97fa-6aef9a4b9ed5': 'Y tế & Sức khỏe',
  'c4c0debd-d1d5-4f8f-b630-1936f1e6d938': 'Nội thất',
  '6010e82b-4381-4a4f-8052-c32e80fec354': 'Thể thao & Dã ngoại',
  '2739d897-de2d-4ef0-b7f6-01112d239778': 'Linh kiện máy tính',
  '08c566f3-2891-44e2-86fa-c2d0eaa90d60': 'Thiết bị ngoại vi',
  'be6bc147-c93f-43bf-b08d-75d87555758f': 'Công cụ & Dụng cụ',
  'e9314023-f4b6-45b2-a242-dc49cac4ca5b': 'Thiết bị mạng',
  'a1311adb-5c6b-406a-8688-0c74f28f3956': 'Thiết bị hình ảnh (Video)',
  '44217aa9-75c8-4554-a89f-62755215f7ea': 'Phụ kiện ô tô',
  '0a23d7f4-888c-465c-9c69-1fae6f18ce86': 'Máy ảnh & Quay phim',
  '8db0faa4-fc64-43eb-856c-034599671463': 'Thiết bị âm thanh',
  '841dae27-991b-460c-be6e-684fdaa28a7b': 'Thiết bị xử lý không khí',
  '60660e2c-3a28-48d3-82b3-d6adc74e1d27': 'Thiết bị nhà bếp',
  '2144415951611757447': 'Máy cưa',
  '2144415923694469257': 'Bộ định tuyến (Router)',
  '2144415927049912542': 'Tivi',
  '2144415923207929981': 'Đầu phát nhạc ô tô',
  '2144415975410238005': 'Loa & Dàn âm thanh',
  '2144415926806642904': 'Nguồn máy tính (PSU)',
  '2144415929331613981': 'Máy vệ sinh hơi nước',
  '2144415926966026460': 'Vi xử lý (CPU)',
  '2144415934800986545': 'Máy hàn hồ quang (Welding)',
  '2144415925086978222': 'Máy quét (Scanner)',
  '2144415973413749245': 'Ổ cứng mạng (NAS)',
  '2144415922092245087': 'Tay cầm chơi game (Joystick)',
  '2144415922016747613': 'Thiết bị phát Wifi',
  '2144415923308593280': 'Máy ghi âm',
  '2144415943818740390': 'Máy hút bụi',
  '2144415939364389423': 'Đồng hồ treo tường/để bàn',
  '2144415924684325027': 'Tai nghe',
  '2144415934348001699': 'Hệ thống báo động xe',
  '2144415922167742561': 'Ổ cứng (HDD/SSD)',
  '2144415924323614873': 'Ấm đun siêu tốc',
  '2144415927452565738': 'Máy may',
  '2144415921421156430': 'Điện thoại cố định',
  '2144415927284793573': 'Card thu hình TV (TV Tuner)',
  '2144415939783819835': 'Giày trượt Patin',
  '2144415948222759717': 'Chuột máy tính',
  '2144415923107266682': 'Máy in',
  'c6a78dd6-79fa-4069-a5b8-68f8d4d6530c': 'Nhạc cụ',
  '2144415924751433893': 'Laptop (Máy tính xách tay)',
  '2144415924575273120': 'Túi xách & Ba lô',
  '2144415925162475696': 'Giấy in',
  '2144415928970903827': 'Màn hình máy tính',
  '2144415926622093523': 'Máy bơm nước',
  '2144415933299425669': 'Máy chiếu',
  '2144415925430911157': 'Máy pha cà phê',
  '2144415922662670447': 'Máy đọc sách (E-book)',
  '2144415929943982381': 'Microphone',
  '2144415944565326522': 'Card mạng (Network Adapter)',
  '2144415926521430224': 'Nồi chiên',
  '2144415942501728900': 'Máy xới đất',
  '2144415925766455485': 'Bàn ủi',
  '2144415927519674604': 'Máy sưởi',
  '2144415925732901052': 'Máy ép trái cây',
  '2144415921588928594': 'Thiết bị định vị GPS',
  '2144415937703444995': 'Tua vít (Screwdriver)',
  '2144415924021624977': 'Máy tính bảng',
  '2144415922738167921': 'Ổ đĩa quang (CD/DVD)',
  '2144415923014991993': 'Camera hành trình',
  '2144415946687644409': 'Máy đánh trứng / Trộn bột',
  '2144415928434032900': 'Máy rửa bát',
  '2144415925665792187': 'Máy xay thịt',
  '2144415938835907105': 'Vỉ nướng điện',
  '2144415939163062825': 'Bơm lốp ô tô',
  '2144415940152918597': 'Đàn Piano',
  '2144415949279724357': 'Cờ lê / Mỏ lết',
  '2144415925506408631': 'Nồi hấp điện',
  '2144415925548351672': 'Máy xay cà phê',
  '2144415927217684707': 'Thiết bị đo thời tiết',
  '2144415959572545640': 'Đèn công trình / Đèn pin',
  '2144415926185885895': 'Máy khoan',
  '2144415948256314150': 'Bàn phím máy tính',
  '9666a341-d17c-4251-b112-0ca26215cb1d': 'Chăm sóc cá nhân',
  '920d9098-29a5-4d5f-9219-ddb1fb7dc661': 'Nội thất phòng tắm',
  '2144415928585027848': 'Pin các loại',
  '2144415925808398526': 'Tông đơ cắt tóc',
  '2144415926890528986': 'Card âm thanh (Sound Card)',
  '2144415929902039340': 'Máy massage',
  '2144415928551473415': 'Đồ chơi trẻ em',
  '2144415956762361880': 'Quạt điện',
  '2144415933198762370': 'Máy tính bỏ túi (Calculator)',
  '2144415965687841050': 'Máy phát điện',
  '2144415937770553861': 'Dập ghim',
  '2144415922771722354': 'Điều khiển TV (Remote)',
  '2144415925472854198': 'Cân sức khỏe',
  '2144415926479487183': 'Máy nướng bánh mì (Toaster)',
  '2144415938005434890': 'Máy đo huyết áp',
  '2144415943122485907': 'Dụng cụ sơn',
  '2144415951678866313': 'Bồn tắm',
  '2144415939683156536': 'Xe đạp'
}

async function updateCategoryNames() {
  console.log('🚀 Bắt đầu quá trình cập nhật tên category...')

  const categoryIds = Object.keys(categoryNameMapping)
  console.log(`📊 Tổng số category cần cập nhật: ${categoryIds.length}`)

  // Kiểm tra xem có bao nhiêu category tồn tại trong database
  const existingCategories = await prisma.category.findMany({
    where: {
      id: {
        in: categoryIds
      }
    },
    select: {
      id: true,
      name: true
    }
  })

  console.log(`✅ Tìm thấy ${existingCategories.length} categories trong database`)

  if (existingCategories.length === 0) {
    console.log('⚠️  Không tìm thấy category nào cần cập nhật.')
    return
  }

  // Cập nhật từng category
  let updatedCount = 0
  let skippedCount = 0

  for (const categoryId of categoryIds) {
    const newName = categoryNameMapping[categoryId]

    try {
      const category = await prisma.category.findUnique({
        where: { id: categoryId }
      })

      if (!category) {
        console.log(`⏭️  Bỏ qua category ${categoryId} - không tồn tại`)
        skippedCount++
        continue
      }

      await prisma.category.update({
        where: { id: categoryId },
        data: { name: newName }
      })

      updatedCount++
      console.log(`✅ [${updatedCount}/${existingCategories.length}] Updated: ${categoryId} -> ${newName}`)
    } catch (error) {
      console.error(`❌ Lỗi khi cập nhật category ${categoryId}:`, error)
    }
  }

  console.log('\n📊 Thống kê:')
  console.log(`   - Categories đã cập nhật: ${updatedCount}`)
  console.log(`   - Categories bỏ qua: ${skippedCount}`)
  console.log(`   - Tổng categories: ${categoryIds.length}`)
}

// Chạy hàm chính và đảm bảo ngắt kết nối Prisma
main()
  .then(async () => {
    console.log('\n🎉 Quá trình cập nhật category names đã hoàn tất!')
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('\n❌ Đã xảy ra lỗi nghiêm trọng trong quá trình cập nhật:', e)
    await prisma.$disconnect()
    process.exit(1)
  })

// Hàm main chỉ để gọi updateCategoryNames
async function main() {
  await updateCategoryNames()
}
