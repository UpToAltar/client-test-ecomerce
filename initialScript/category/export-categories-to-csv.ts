import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function main() {
  console.log('📤 Starting to export categories to CSV...\n')

  try {
    // Get all categories
    const categories = await prisma.category.findMany({
      where: {
        deletedAt: null
      },
      select: {
        id: true,
        name: true,
        logo: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    console.log(`📊 Found ${categories.length} categories\n`)

    if (categories.length === 0) {
      console.log('⚠️  No categories found to export')
      return
    }

    // Create CSV content
    const csvHeader = 'id,name,logo\n'
    const csvRows = categories
      .map((category) => {
        // Escape commas and quotes in fields
        const escapedName = `"${category.name.replace(/"/g, '""')}"`
        const escapedLogo = category.logo ? `"${category.logo.replace(/"/g, '""')}"` : '""'

        return `${category.id},${escapedName},${escapedLogo}`
      })
      .join('\n')

    const csvContent = csvHeader + csvRows

    // Save to file
    const outputDir = path.join(process.cwd(), 'initialScript', 'category', 'data')
    const outputPath = path.join(outputDir, 'categories-export.csv')

    // Create directory if not exists
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
    }

    fs.writeFileSync(outputPath, csvContent, 'utf-8')

    console.log(`✅ Successfully exported ${categories.length} categories`)
    console.log(`📁 File saved to: ${outputPath}\n`)

    // Show preview
    console.log('📝 Preview (first 5 rows):')
    console.log('─'.repeat(80))
    categories.slice(0, 5).forEach((cat, index) => {
      console.log(`${index + 1}. ${cat.name} (${cat.id})`)
      if (cat.logo) {
        console.log(`   Logo: ${cat.logo.substring(0, 50)}${cat.logo.length > 50 ? '...' : ''}`)
      }
    })
    console.log('─'.repeat(80))
  } catch (error) {
    console.error('❌ Error exporting categories:', error)
    throw error
  }
}

main()
  .catch((e) => {
    console.error('❌ Fatal error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
