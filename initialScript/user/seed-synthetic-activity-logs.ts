import { PrismaClient, ActivityType } from '@prisma/client'

const prisma = new PrismaClient()

// Ground truth rules - if user buys source, 85% chance they buy target in SAME order
const CATEGORY_RULES = [
  { source: 'computers.components.cpu', target: 'computers.components.motherboard' },
  { source: 'computers.components.cpu', target: 'computers.components.cooler' },
  { source: 'computers.components.motherboard', target: 'computers.components.cpu' },
  { source: 'computers.components.motherboard', target: 'computers.components.hdd' },
  { source: 'computers.components.videocards', target: 'computers.components.power_supply' },
  { source: 'computers.desktop', target: 'computers.peripherals.monitor' },
  { source: 'computers.desktop', target: 'computers.peripherals.keyboard' },
  { source: 'computers.desktop', target: 'computers.peripherals.mouse' },
  { source: 'computers.notebook', target: 'accessories.bag' },
  { source: 'computers.notebook', target: 'computers.peripherals.mouse' },
  { source: 'computers.peripherals.printer', target: 'stationery.cartrige' },
  { source: 'computers.peripherals.printer', target: 'stationery.paper' },
  { source: 'construction.tools.drill', target: 'construction.tools.screw' },
  { source: 'construction.tools.drill', target: 'apparel.glove' },
  { source: 'construction.tools.welding', target: 'apparel.glove' },
  { source: 'construction.tools.welding', target: 'construction.tools.generator' },
  { source: 'construction.tools.painting', target: 'apparel.glove' },
  { source: 'electronics.video.tv_remote', target: 'stationery.battery' },
  { source: 'kids.toys', target: 'stationery.battery' },
  { source: 'electronics.clocks', target: 'stationery.battery' },
  { source: 'appliances.personal.scales', target: 'stationery.battery' },
  { source: 'auto.accessories.player', target: 'electronics.audio.acoustic' },
  { source: 'appliances.kitchen.coffee_machine', target: 'appliances.kitchen.coffee_grinder' },
  { source: 'appliances.kitchen.mixer', target: 'appliances.personal.scales' },
  { source: 'appliances.kitchen.fryer', target: 'appliances.kitchen.toster' },
  { source: 'sport.bicycle', target: 'apparel.glove' },
  { source: 'computers.peripherals.joystick', target: 'computers.components.videocards' }
]

const CONFIDENCE_PROBABILITY = 0.85 // 85% chance to buy target when buying source
const MIN_ORDERS_PER_USER = 1
const MAX_ORDERS_PER_USER = 5
const PRODUCTS_PER_ORDER = [1, 2, 3] // Random number of products per order

/**
 * Get all descendant category IDs recursively
 */
async function getAllDescendantCategoryIds(categoryIds: string[]): Promise<string[]> {
  const allCategoryIds = new Set<string>(categoryIds)

  const getChildren = async (parentIds: string[]): Promise<void> => {
    if (parentIds.length === 0) return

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
    const newIds = childIds.filter((id) => !allCategoryIds.has(id))
    newIds.forEach((id) => allCategoryIds.add(id))

    if (newIds.length > 0) {
      await getChildren(newIds)
    }
  }

  await getChildren(categoryIds)
  return Array.from(allCategoryIds)
}

/**
 * Get random element from array
 */
function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * Check if random event happens with given probability
 */
function shouldHappen(probability: number): boolean {
  return Math.random() < probability
}

interface CategoryProductMap {
  [categoryOriginalName: string]: {
    categoryId: string
    products: Array<{ id: string; name: string }>
  }
}

async function main() {
  console.log('🎲 Starting synthetic user activity log seeding...\n')

  try {
    // Step 1: Get all users
    console.log('📊 Fetching users...')
    const users = await prisma.user.findMany({
      where: {
        deletedAt: null
      },
      select: {
        id: true
      }
    })
    console.log(`✅ Found ${users.length} users\n`)

    // Step 2: Build category-product mapping
    console.log('📦 Building category-product mapping...')
    const categoryProductMap: CategoryProductMap = {}

    // Get all unique category names from rules
    const allCategoryNames = new Set<string>()
    CATEGORY_RULES.forEach((rule) => {
      allCategoryNames.add(rule.source)
      allCategoryNames.add(rule.target)
    })

    for (const categoryName of allCategoryNames) {
      // Find category by originalName
      const category = await prisma.category.findFirst({
        where: {
          originalName: categoryName,
          deletedAt: null
        },
        select: {
          id: true,
          name: true
        }
      })

      if (!category) {
        console.log(`⚠️  Category not found: ${categoryName}`)
        continue
      }

      // Get all descendant categories
      const allCategoryIds = await getAllDescendantCategoryIds([category.id])

      // Get products from this category and all descendants
      const products = await prisma.product.findMany({
        where: {
          categoryId: {
            in: allCategoryIds
          },
          deletedAt: null,
          publishedAt: {
            not: null,
            lte: new Date()
          }
        },
        select: {
          id: true,
          name: true
        },
        take: 50 // Limit to 50 products per category for performance
      })

      if (products.length > 0) {
        categoryProductMap[categoryName] = {
          categoryId: category.id,
          products
        }
        console.log(`  ✅ ${categoryName}: ${products.length} products`)
      } else {
        console.log(`  ⚠️  ${categoryName}: No products found`)
      }
    }

    console.log(`\n📊 Category-product mapping complete: ${Object.keys(categoryProductMap).length} categories\n`)

    // Step 3: Create a buyer role user (shop owner) for orders
    const shopOwner = await prisma.user.findFirst({
      where: {
        role: {
          name: 'ADMIN'
        }
      }
    })

    if (!shopOwner) {
      throw new Error('No admin user found to act as shop owner')
    }

    // Step 4: Get payment for orders
    let payment = await prisma.payment.findFirst()
    if (!payment) {
      payment = await prisma.payment.create({
        data: {
          status: 'SUCCESS'
        }
      })
    }

    // Step 5: Generate synthetic orders and activity logs
    console.log('🔄 Generating synthetic orders and activity logs...\n')

    let totalOrders = 0
    let totalActivityLogs = 0
    let enforcedRules = 0

    for (let i = 0; i < users.length; i++) {
      const user = users[i]
      const numOrders =
        Math.floor(Math.random() * (MAX_ORDERS_PER_USER - MIN_ORDERS_PER_USER + 1)) + MIN_ORDERS_PER_USER

      // Progress indicator
      if ((i + 1) % 1000 === 0) {
        console.log(`  Progress: ${i + 1}/${users.length} users processed...`)
      }

      for (let j = 0; j < numOrders; j++) {
        // Randomly select a rule to enforce
        const rule = randomElement(CATEGORY_RULES)

        // Check if both categories have products
        if (!categoryProductMap[rule.source] || !categoryProductMap[rule.target]) {
          continue
        }

        // Create order
        const order = await prisma.order.create({
          data: {
            userId: user.id,
            status: 'DELIVERED',
            shopId: shopOwner.id,
            paymentId: payment.id,
            receiver: {
              name: 'Test User',
              phone: '0123456789',
              address: 'Test Address'
            }
          }
        })

        totalOrders++

        // Get source product
        const sourceProduct = randomElement(categoryProductMap[rule.source].products)

        // Create activity log for source product
        await prisma.userActivityLog.create({
          data: {
            userId: user.id,
            activityType: ActivityType.CREATE_ORDER,
            productId: sourceProduct.id,
            orderId: order.id
          }
        })
        totalActivityLogs++

        // 85% chance to also buy target product in SAME order
        if (shouldHappen(CONFIDENCE_PROBABILITY)) {
          const targetProduct = randomElement(categoryProductMap[rule.target].products)

          await prisma.userActivityLog.create({
            data: {
              userId: user.id,
              activityType: ActivityType.CREATE_ORDER,
              productId: targetProduct.id,
              orderId: order.id
            }
          })
          totalActivityLogs++
          enforcedRules++
        }

        // Optionally add more random products to the same order (to make it more realistic)
        const additionalProducts = Math.random() > 0.7 ? 1 : 0
        for (let k = 0; k < additionalProducts; k++) {
          const randomCategoryName = randomElement(Object.keys(categoryProductMap))
          if (categoryProductMap[randomCategoryName].products.length > 0) {
            const randomProduct = randomElement(categoryProductMap[randomCategoryName].products)
            await prisma.userActivityLog.create({
              data: {
                userId: user.id,
                activityType: ActivityType.CREATE_ORDER,
                productId: randomProduct.id,
                orderId: order.id
              }
            })
            totalActivityLogs++
          }
        }

        // Connect products to order
        const orderProductIds = await prisma.userActivityLog.findMany({
          where: {
            orderId: order.id
          },
          select: {
            productId: true
          }
        })

        const uniqueProductIds = [...new Set(orderProductIds.map((log) => log.productId).filter((id) => id !== null))]

        if (uniqueProductIds.length > 0) {
          await prisma.order.update({
            where: {
              id: order.id
            },
            data: {
              products: {
                connect: uniqueProductIds.map((id) => ({ id }))
              }
            }
          })
        }
      }
    }

    console.log('\n✅ Seeding complete!\n')
    console.log('📊 Statistics:')
    console.log(`   👥 Users processed: ${users.length}`)
    console.log(`   📦 Orders created: ${totalOrders}`)
    console.log(`   📝 Activity logs created: ${totalActivityLogs}`)
    console.log(`   🎯 Rules enforced: ${enforcedRules}`)
    console.log(`   📈 Enforcement rate: ${((enforcedRules / totalOrders) * 100).toFixed(2)}%`)
    console.log(`   📊 Avg logs per user: ${(totalActivityLogs / users.length).toFixed(2)}`)
  } catch (error) {
    console.error('❌ Error seeding data:', error)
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
