import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import csv from 'csv-parser'

const prisma = new PrismaClient()

interface CSVRow {
  category_id: string
  category_code: string
  [key: string]: any
}

async function main() {
  console.log('Starting migration: Update Category originalName from CSV...')

  const csvFilePath = path.join(__dirname, '../../initialScript/product/data/products_for_import_with_category.csv')

  if (!fs.existsSync(csvFilePath)) {
    console.error(`CSV file not found at: ${csvFilePath}`)
    process.exit(1)
  }

  const categoryMap = new Map<string, string>()

  // Đọc CSV file
  await new Promise<void>((resolve, reject) => {
    fs.createReadStream(csvFilePath)
      .pipe(csv())
      .on('data', (row: CSVRow) => {
        if (row.category_id && row.category_code) {
          // Store unique category_id -> category_code mappings
          categoryMap.set(row.category_id.trim(), row.category_code.trim())
        }
      })
      .on('end', () => {
        console.log(`Loaded ${categoryMap.size} unique categories from CSV`)
        resolve()
      })
      .on('error', reject)
  })

  // Update categories
  let updateCount = 0
  let notFoundCount = 0
  const notFoundCategories: string[] = []

  for (const [categoryId, categoryCode] of categoryMap.entries()) {
    try {
      const result = await prisma.category.updateMany({
        where: {
          id: categoryId
        },
        data: {
          originalName: categoryCode
        }
      })

      if (result.count > 0) {
        updateCount += result.count
        console.log(`✓ Updated category ${categoryId} with originalName: ${categoryCode}`)
      } else {
        notFoundCount++
        notFoundCategories.push(categoryId)
        console.warn(`⚠ Category not found: ${categoryId}`)
      }
    } catch (error) {
      console.error(`✗ Error updating category ${categoryId}:`, error)
    }
  }

  // Set default value 'x' for remaining NULL categories
  const defaultResult = await prisma.category.updateMany({
    where: {
      originalName: null
    },
    data: {
      originalName: 'x'
    }
  })

  console.log('\n========== Migration Summary ==========')
  console.log(`Total unique categories in CSV: ${categoryMap.size}`)
  console.log(`Successfully updated: ${updateCount}`)
  console.log(`Not found in database: ${notFoundCount}`)
  console.log(`Set default 'x' for: ${defaultResult.count} categories`)
  console.log('=======================================\n')

  if (notFoundCategories.length > 0 && notFoundCategories.length < 10) {
    console.log('Not found category IDs:', notFoundCategories)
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
