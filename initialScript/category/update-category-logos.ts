import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * Get all descendant category IDs recursively
 * This will traverse down to the deepest level of the category tree
 */
async function getAllDescendantCategoryIds(categoryIds: string[]): Promise<string[]> {
  const allCategoryIds = new Set<string>(categoryIds)

  // Function to recursively get children at all levels
  const getChildren = async (parentIds: string[]): Promise<void> => {
    if (parentIds.length === 0) return

    // Find all direct children of current level parents
    const children = await prisma.category.findMany({
      where: {
        parentCategoryId: {
          in: parentIds
        },
        deletedAt: null
      },
      select: {
        id: true
      }
    })

    const childIds = children.map((c) => c.id)

    // Filter out IDs we've already processed to avoid infinite loops
    const newIds = childIds.filter((id) => !allCategoryIds.has(id))
    newIds.forEach((id) => allCategoryIds.add(id))

    // Continue recursion with children until we reach leaf categories
    if (newIds.length > 0) {
      await getChildren(newIds)
    }
  }

  await getChildren(categoryIds)

  return Array.from(allCategoryIds)
}

async function main() {
  console.log('🎨 Starting to update category logos...\n')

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
      }
    })

    console.log(`📊 Found ${categories.length} categories to update\n`)

    let updatedCount = 0
    let skippedCount = 0
    let avatarCount = 0

    for (const category of categories) {
      let newLogo: string

      // Get all descendant category IDs including the current category
      const allCategoryIds = await getAllDescendantCategoryIds([category.id])

      // Get products from this category and all its descendants
      const products = await prisma.product.findMany({
        where: {
          categoryId: {
            in: allCategoryIds
          },
          deletedAt: null,
          publishedAt: {
            not: null,
            lte: new Date()
          },
          images: {
            isEmpty: false
          }
        },
        select: {
          id: true,
          name: true,
          images: true
        },
        take: 1 // Only need one product
      })

      // Check if category or its descendants have products with images
      if (products.length > 0 && products[0].images.length > 0) {
        // Use first image from first product
        newLogo = products[0].images[0]
        console.log(`✅ ${category.name}: Using product image`)
        console.log(`   Product: ${products[0].name}`)
        console.log(`   Image: ${newLogo.substring(0, 60)}...`)
      } else {
        // Use UI Avatars with category name
        const encodedName = encodeURIComponent(category.name)
        newLogo = `https://ui-avatars.com/api/?name=${encodedName}&size=400&background=random&color=fff&bold=true`
        console.log(`🎭 ${category.name}: Using UI Avatar (no products found in category tree)`)
        console.log(`   URL: ${newLogo}`)
        avatarCount++
      }

      // Update category logo
      await prisma.category.update({
        where: { id: category.id },
        data: { logo: newLogo }
      })

      updatedCount++
    }

    console.log('\n📊 Summary:')
    console.log(`   ✅ Total updated: ${updatedCount}`)
    console.log(`   🖼️  From product images: ${updatedCount - avatarCount}`)
    console.log(`   🎭 From UI Avatars: ${avatarCount}`)
    console.log(`   ⏭️  Skipped: ${skippedCount}`)
  } catch (error) {
    console.error('❌ Error updating category logos:', error)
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
