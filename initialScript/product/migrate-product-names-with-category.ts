import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function migrateProductNames() {
  try {
    console.log('Starting product name migration...')

    // Fetch all products with their categories
    const products = await prisma.product.findMany({
      where: {
        categoryId: {
          not: null
        },
        deletedAt: null
      },
      include: {
        category: true
      }
    })

    console.log(`Found ${products.length} products with categories to process`)

    let updatedCount = 0
    let skippedCount = 0

    for (const product of products) {
      if (!product.category) {
        skippedCount++
        continue
      }

      const categoryName = product.category.name
      const currentProductName = product.name

      // Check if the product name already starts with the category name
      if (currentProductName.startsWith(categoryName)) {
        console.log(`Skipping product ${product.id}: already has category name`)
        skippedCount++
        continue
      }

      // Prepend category name to product name
      const newProductName = `${categoryName} ${currentProductName}`

      await prisma.product.update({
        where: { id: product.id },
        data: { name: newProductName }
      })

      console.log(`Updated product ${product.id}: "${currentProductName}" -> "${newProductName}"`)
      updatedCount++
    }

    console.log('\n=== Migration Summary ===')
    console.log(`Total products processed: ${products.length}`)
    console.log(`Products updated: ${updatedCount}`)
    console.log(`Products skipped: ${skippedCount}`)
    console.log('Product name migration completed successfully!')
  } catch (error) {
    console.error('Error during product name migration:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

migrateProductNames()
  .then(() => {
    process.exit(0)
  })
  .catch((error) => {
    console.error('Migration failed:', error)
    process.exit(1)
  })
