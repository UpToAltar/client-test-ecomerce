import { PrismaClient } from '@prisma/client'
import { writeFileSync } from 'fs'
import { join } from 'path'

const prisma = new PrismaClient()

interface CsvRow {
  id: string
  userId: string
  userName: string
  userEmail: string
  activityType: string
  productId: string
  productName: string
  skuId: string
  skuValue: string
  orderId: string
  orderStatus: string
  createdAt: string
}

function escapeCsvValue(value: any): string {
  if (value === null || value === undefined) {
    return ''
  }
  
  const stringValue = String(value)
  
  // If value contains comma, quote, or newline, wrap in quotes and escape quotes
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`
  }
  
  return stringValue
}

function convertToCsv(data: CsvRow[]): string {
  const headers = [
    'ID',
    'User ID',
    'User Name',
    'User Email',
    'Activity Type',
    'Product ID',
    'Product Name',
    'SKU ID',
    'SKU Value',
    'Order ID',
    'Order Status',
    'Created At'
  ]
  
  const csvRows = [headers.join(',')]
  
  for (const row of data) {
    const values = [
      escapeCsvValue(row.id),
      escapeCsvValue(row.userId),
      escapeCsvValue(row.userName),
      escapeCsvValue(row.userEmail),
      escapeCsvValue(row.activityType),
      escapeCsvValue(row.productId),
      escapeCsvValue(row.productName),
      escapeCsvValue(row.skuId),
      escapeCsvValue(row.skuValue),
      escapeCsvValue(row.orderId),
      escapeCsvValue(row.orderStatus),
      escapeCsvValue(row.createdAt)
    ]
    csvRows.push(values.join(','))
  }
  
  return csvRows.join('\n')
}

async function exportUserActivityLogs() {
  try {
    console.log('🔍 Fetching UserActivityLog data...')
    
    const activityLogs = await prisma.userActivityLog.findMany({
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        product: {
          select: {
            id: true,
            name: true
          }
        },
        sku: {
          select: {
            id: true,
            value: true
          }
        },
        order: {
          select: {
            id: true,
            status: true
          }
        }
      }
    })
    
    console.log(`📊 Found ${activityLogs.length} activity logs`)
    
    // Transform data to CSV format
    const csvData: CsvRow[] = activityLogs.map((log) => ({
      id: log.id,
      userId: log.userId,
      userName: log.user?.name || '',
      userEmail: log.user?.email || '',
      activityType: log.activityType,
      productId: log.productId || '',
      productName: log.product?.name || '',
      skuId: log.skuId || '',
      skuValue: log.sku?.value || '',
      orderId: log.orderId || '',
      orderStatus: log.order?.status || '',
      createdAt: log.createdAt.toISOString()
    }))
    
    // Convert to CSV
    const csvContent = convertToCsv(csvData)
    
    // Generate filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const filename = `user-activity-logs-${timestamp}.csv`
    const filepath = join(process.cwd(), filename)
    
    // Write to file
    writeFileSync(filepath, csvContent, 'utf-8')
    
    console.log(`✅ Successfully exported to: ${filepath}`)
    console.log(`📁 Total records: ${csvData.length}`)
    
  } catch (error) {
    console.error('❌ Error exporting UserActivityLog:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the export
exportUserActivityLogs()
  .then(() => {
    console.log('🎉 Export completed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Export failed:', error)
    process.exit(1)
  })
