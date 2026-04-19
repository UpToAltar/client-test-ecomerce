import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

interface CategoryRelationData {
  source_category: string
  target_category: string
  relation_type: 'compatible' | 'accessory' | 'consumable' | 'substitute'
  weight: number
  description: string
}

const relationData: CategoryRelationData[] = [
  // Computer Components
  {
    source_category: 'computers.components.cpu',
    target_category: 'computers.components.motherboard',
    relation_type: 'compatible',
    weight: 10,
    description: 'CPU requires Motherboard'
  },
  {
    source_category: 'computers.components.cpu',
    target_category: 'computers.components.cooler',
    relation_type: 'compatible',
    weight: 9,
    description: 'CPU requires Cooler'
  },
  {
    source_category: 'computers.components.motherboard',
    target_category: 'computers.components.cpu',
    relation_type: 'compatible',
    weight: 10,
    description: 'Motherboard requires CPU'
  },
  {
    source_category: 'computers.components.motherboard',
    target_category: 'computers.components.hdd',
    relation_type: 'compatible',
    weight: 8,
    description: 'Motherboard requires Storage'
  },
  {
    source_category: 'computers.components.videocards',
    target_category: 'computers.components.power_supply',
    relation_type: 'compatible',
    weight: 9,
    description: 'GPU needs strong PSU'
  },

  // Desktop Accessories
  {
    source_category: 'computers.desktop',
    target_category: 'computers.peripherals.monitor',
    relation_type: 'accessory',
    weight: 10,
    description: 'PC needs Monitor'
  },
  {
    source_category: 'computers.desktop',
    target_category: 'computers.peripherals.keyboard',
    relation_type: 'accessory',
    weight: 8,
    description: 'PC needs Keyboard'
  },
  {
    source_category: 'computers.desktop',
    target_category: 'computers.peripherals.mouse',
    relation_type: 'accessory',
    weight: 8,
    description: 'PC needs Mouse'
  },

  // Laptop Accessories
  {
    source_category: 'computers.notebook',
    target_category: 'accessories.bag',
    relation_type: 'accessory',
    weight: 9,
    description: 'Laptop needs Bag'
  },
  {
    source_category: 'computers.notebook',
    target_category: 'computers.peripherals.mouse',
    relation_type: 'accessory',
    weight: 7,
    description: 'Laptop needs Mouse'
  },

  // Printer Consumables
  {
    source_category: 'computers.peripherals.printer',
    target_category: 'stationery.cartrige',
    relation_type: 'consumable',
    weight: 10,
    description: 'Printer needs Ink'
  },
  {
    source_category: 'computers.peripherals.printer',
    target_category: 'stationery.paper',
    relation_type: 'consumable',
    weight: 9,
    description: 'Printer needs Paper'
  },

  // Construction Tools
  {
    source_category: 'construction.tools.drill',
    target_category: 'construction.tools.screw',
    relation_type: 'consumable',
    weight: 10,
    description: 'Drill needs Screws'
  },
  {
    source_category: 'construction.tools.drill',
    target_category: 'apparel.glove',
    relation_type: 'accessory',
    weight: 7,
    description: 'Safety gloves for drilling'
  },
  {
    source_category: 'construction.tools.welding',
    target_category: 'apparel.glove',
    relation_type: 'accessory',
    weight: 10,
    description: 'Safety gloves for welding'
  },
  {
    source_category: 'construction.tools.welding',
    target_category: 'construction.tools.generator',
    relation_type: 'compatible',
    weight: 6,
    description: 'Generator for remote welding'
  },
  {
    source_category: 'construction.tools.painting',
    target_category: 'apparel.glove',
    relation_type: 'accessory',
    weight: 8,
    description: 'Gloves for painting'
  },

  // Electronics
  {
    source_category: 'electronics.video.tv_remote',
    target_category: 'stationery.battery',
    relation_type: 'consumable',
    weight: 10,
    description: 'Remote needs Battery'
  },
  {
    source_category: 'kids.toys',
    target_category: 'stationery.battery',
    relation_type: 'consumable',
    weight: 10,
    description: 'Toys often need Battery'
  },
  {
    source_category: 'electronics.clocks',
    target_category: 'stationery.battery',
    relation_type: 'consumable',
    weight: 10,
    description: 'Clocks need Battery'
  },
  {
    source_category: 'appliances.personal.scales',
    target_category: 'stationery.battery',
    relation_type: 'consumable',
    weight: 9,
    description: 'Scales need Battery'
  },

  // Auto Accessories
  {
    source_category: 'auto.accessories.player',
    target_category: 'electronics.audio.acoustic',
    relation_type: 'compatible',
    weight: 8,
    description: 'Car Player needs Speakers'
  },

  // Kitchen Appliances
  {
    source_category: 'appliances.kitchen.coffee_machine',
    target_category: 'appliances.kitchen.coffee_grinder',
    relation_type: 'accessory',
    weight: 8,
    description: 'Coffee machine & Grinder pair'
  },
  {
    source_category: 'appliances.kitchen.mixer',
    target_category: 'appliances.personal.scales',
    relation_type: 'accessory',
    weight: 6,
    description: 'Mixer & Scales for baking'
  },
  {
    source_category: 'appliances.kitchen.fryer',
    target_category: 'appliances.kitchen.toster',
    relation_type: 'accessory',
    weight: 4,
    description: 'Kitchen breakfast set'
  },

  // Sports
  {
    source_category: 'sport.bicycle',
    target_category: 'apparel.glove',
    relation_type: 'accessory',
    weight: 7,
    description: 'Gloves for cycling'
  },

  // Gaming
  {
    source_category: 'computers.peripherals.joystick',
    target_category: 'computers.components.videocards',
    relation_type: 'accessory',
    weight: 5,
    description: 'Gamer needs GPU & Joystick'
  }
]

async function findCategoryByOriginalName(originalName: string) {
  return await prisma.category.findFirst({
    where: { originalName }
  })
}

async function main() {
  console.log('🌱 Starting to seed category relations...')

  let successCount = 0
  let skipCount = 0
  let errorCount = 0

  for (const relation of relationData) {
    try {
      const sourceCategory = await findCategoryByOriginalName(relation.source_category)
      const targetCategory = await findCategoryByOriginalName(relation.target_category)

      if (!sourceCategory) {
        console.warn(`⚠️  Source category not found: ${relation.source_category}`)
        skipCount++
        continue
      }

      if (!targetCategory) {
        console.warn(`⚠️  Target category not found: ${relation.target_category}`)
        skipCount++
        continue
      }

      // Check if relation already exists
      const existing = await prisma.categoryRelation.findUnique({
        where: {
          sourceCategoryId_targetCategoryId_relationType: {
            sourceCategoryId: sourceCategory.id,
            targetCategoryId: targetCategory.id,
            relationType: relation.relation_type.toUpperCase() as any
          }
        }
      })

      if (existing) {
        console.log(`⏭️  Relation already exists: ${relation.source_category} -> ${relation.target_category}`)
        skipCount++
        continue
      }

      await prisma.categoryRelation.create({
        data: {
          sourceCategoryId: sourceCategory.id,
          targetCategoryId: targetCategory.id,
          relationType: relation.relation_type.toUpperCase() as any,
          weight: relation.weight,
          baseWeight: relation.weight,
          description: relation.description
        }
      })

      console.log(
        `✅ Created: ${relation.source_category} -> ${relation.target_category} (${relation.relation_type}, weight: ${relation.weight})`
      )
      successCount++
    } catch (error) {
      console.error(`❌ Error creating relation ${relation.source_category} -> ${relation.target_category}:`, error)
      errorCount++
    }
  }

  console.log('\n📊 Summary:')
  console.log(`   ✅ Success: ${successCount}`)
  console.log(`   ⏭️  Skipped: ${skipCount}`)
  console.log(`   ❌ Errors: ${errorCount}`)
  console.log(`   📝 Total: ${relationData.length}`)
}

main()
  .catch((e) => {
    console.error('❌ Fatal error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
