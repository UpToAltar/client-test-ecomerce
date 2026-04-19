import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import csv from 'csv-parser'

const prisma = new PrismaClient()

interface CSVRow {
  id: string
  name: string
  category_id: string
  category_code: string
  [key: string]: any
}

async function main() {
  console.log('Starting migration: Update Product categoryId from CSV...')

  const csvFilePath = path.join(__dirname, '../data/products_for_import_with_category.csv')

  if (!fs.existsSync(csvFilePath)) {
    console.error(`CSV file not found at: ${csvFilePath}`)
    process.exit(1)
  }

  const productCategoryMap = new Map<string, { categoryId: string; categoryCode: string }>() // productName -> {categoryId, categoryCode}

  // Đọc CSV file
  await new Promise<void>((resolve, reject) => {
    fs.createReadStream(csvFilePath)
      .pipe(csv())
      .on('data', (row: CSVRow) => {
        if (row.name && row.category_id && row.category_code) {
          // Map product name to category info
          productCategoryMap.set(row.name.trim(), {
            categoryId: row.category_id.trim(),
            categoryCode: row.category_code.trim()
          })
        }
      })
      .on('end', () => {
        console.log(`Loaded ${productCategoryMap.size} products from CSV`)
        resolve()
      })
      .on('error', reject)
  })

  // Update products
  let updateCount = 0
  let notFoundCount = 0
  let errorCount = 0
  let categoryNotFoundCount = 0
  let foundByOriginalNameCount = 0
  const notFoundProducts: string[] = []
  const notFoundCategories = new Set<string>()

  for (const [productName, categoryInfo] of productCategoryMap.entries()) {
    try {
      // First check if category exists by ID
      let category = await prisma.category.findUnique({
        where: { id: categoryInfo.categoryId },
        select: { id: true }
      })

      // If not found by ID, try to find by originalName
      if (!category) {
        category = await prisma.category.findFirst({
          where: { originalName: categoryInfo.categoryCode },
          select: { id: true }
        })

        if (category) {
          foundByOriginalNameCount++
        }
      }

      if (!category) {
        categoryNotFoundCount++
        notFoundCategories.add(categoryInfo.categoryCode)
        continue // Skip this product
      }

      const result = await prisma.product.updateMany({
        where: {
          name: productName
        },
        data: {
          categoryId: category.id
        }
      })

      if (result.count > 0) {
        updateCount += result.count
        if (updateCount % 100 === 0) {
          console.log(`Progress: ${updateCount} products updated...`)
        }
      } else {
        notFoundCount++
        if (notFoundProducts.length < 20) {
          notFoundProducts.push(productName)
        }
      }
    } catch (error) {
      errorCount++
      const errorMessage = error instanceof Error ? error.message : String(error)
      console.error(`✗ Error updating product "${productName}":`, errorMessage)
    }
  }

  console.log('\n========== Migration Summary ==========')
  console.log(`Total products in CSV: ${productCategoryMap.size}`)
  console.log(`Successfully updated: ${updateCount}`)
  console.log(`Found by originalName: ${foundByOriginalNameCount}`)
  console.log(`Product not found in database: ${notFoundCount}`)
  console.log(`Category not found (skipped): ${categoryNotFoundCount}`)
  console.log(`Errors: ${errorCount}`)
  console.log('=======================================\n')

  if (notFoundCategories.size > 0) {
    console.log(`\nUnique categories not found: ${notFoundCategories.size}`)
    console.log('Sample category IDs (first 10):')
    Array.from(notFoundCategories)
      .slice(0, 10)
      .forEach((id, idx) => {
        console.log(`  ${idx + 1}. ${id}`)
      })
  }

  if (notFoundProducts.length > 0) {
    console.log('\nSample not found products (first 20):')
    notFoundProducts.forEach((name, idx) => {
      console.log(`  ${idx + 1}. ${name}`)
    })
  }
}

main()
  .catch((e) => {
    console.error('Migration failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
