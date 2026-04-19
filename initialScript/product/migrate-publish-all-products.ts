import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🚀 Starting to publish all products...\n')

  try {
    // Get products that are not published
    const unpublishedProducts = await prisma.product.findMany({
      where: {
        OR: [{ publishedAt: null }, { publishedAt: { gt: new Date() } }],
        deletedAt: null
      },
      select: {
        id: true,
        name: true,
        publishedAt: true
      }
    })

    console.log(`📊 Found ${unpublishedProducts.length} unpublished products\n`)

    if (unpublishedProducts.length === 0) {
      console.log('✅ All products are already published!')
      return
    }

    // Show sample of products to be published
    console.log('📝 Sample products to be published:')
    unpublishedProducts.slice(0, 5).forEach((product) => {
      console.log(`   - ${product.name} (${product.id})`)
    })
    if (unpublishedProducts.length > 5) {
      console.log(`   ... and ${unpublishedProducts.length - 5} more\n`)
    } else {
      console.log('')
    }

    // Update all unpublished products
    const result = await prisma.product.updateMany({
      where: {
        OR: [{ publishedAt: null }, { publishedAt: { gt: new Date() } }],
        deletedAt: null
      },
      data: {
        publishedAt: new Date()
      }
    })

    console.log(`✅ Successfully published ${result.count} products!`)
    console.log(`📅 Published at: ${new Date().toISOString()}\n`)

    // Verify the update
    const remainingUnpublished = await prisma.product.count({
      where: {
        OR: [{ publishedAt: null }, { publishedAt: { gt: new Date() } }],
        deletedAt: null
      }
    })

    if (remainingUnpublished === 0) {
      console.log('✅ Verification successful: All products are now published!')
    } else {
      console.warn(`⚠️  Warning: ${remainingUnpublished} products still unpublished`)
    }
  } catch (error) {
    console.error('❌ Error publishing products:', error)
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
