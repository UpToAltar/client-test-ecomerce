import { Injectable } from '@nestjs/common'
import { PrismaService } from 'src/shared/services/prisma.service'

interface CategoryPairStats {
  sourceCategory: string
  targetCategory: string
  support: number
  confidence: number
  lift: number
  coOccurrenceCount: number
}

interface MiningConfig {
  minSupport?: number // Minimum support threshold (default: 0.001)
  minConfidence?: number // Minimum confidence threshold (default: 0.1)
  minLift?: number // Minimum lift threshold (default: 1.2)
  activityTypes?: string[] // Activity types to consider (default: all)
  timeWindow?: number // Time window in days (default: all time)
}

@Injectable()
export class CategoryRelationMiningService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Main function to mine category relations from user activity logs
   * Uses Association Rule Mining (Apriori Algorithm) with Lift metric
   */
  async mineAndUpdateCategoryRelations(config: MiningConfig = {}) {
    const {
      minSupport = 0.001,
      minConfidence = 0.1,
      minLift = 1.2,
      activityTypes = ['VIEW_PRODUCT', 'ADD_TO_CART', 'CREATE_ORDER'],
      timeWindow
    } = config

    console.log('🔍 Starting Category Relation Mining...')
    console.log(`📊 Config: minSupport=${minSupport}, minConfidence=${minConfidence}, minLift=${minLift}`)
    console.log(`📅 Activity types: ${activityTypes.join(', ')}`)

    // Step 1: Build user sessions (baskets)
    const sessions = await this.buildUserSessions(activityTypes, timeWindow)
    console.log(`✅ Built ${sessions.size} user sessions`)

    if (sessions.size === 0) {
      console.log('⚠️  No sessions found. Aborting.')
      return { success: false, message: 'No user sessions found' }
    }

    // Step 2: Calculate category frequencies
    const categoryStats = await this.calculateCategoryStats(sessions)
    console.log(`✅ Calculated stats for ${categoryStats.size} categories`)

    // Step 3: Mine category pairs and calculate metrics
    const categoryPairs = this.mineCategoryPairs(sessions, categoryStats, sessions.size)
    console.log(`✅ Discovered ${categoryPairs.length} category pairs`)

    // Step 4: Filter by thresholds
    const validPairs = categoryPairs.filter(
      (pair) => pair.support >= minSupport && pair.confidence >= minConfidence && pair.lift >= minLift
    )
    console.log(`✅ Filtered to ${validPairs.length} valid pairs (after thresholds)`)

    if (validPairs.length === 0) {
      console.log('⚠️  No valid pairs found after filtering.')
      return { success: true, message: 'No valid relations found', count: 0 }
    }

    // Step 5: Update CategoryRelation table
    const updateResult = await this.updateCategoryRelationTable(validPairs)
    console.log(`✅ Upserted ${updateResult.created} relations`)

    return {
      success: true,
      message: 'Category relations updated successfully',
      stats: {
        totalSessions: sessions.size,
        totalPairs: categoryPairs.length,
        validPairs: validPairs.length,
        upserted: updateResult.created,
        topRelations: validPairs
          .sort((a, b) => b.lift - a.lift)
          .slice(0, 10)
          .map((p) => ({
            source: p.sourceCategory,
            target: p.targetCategory,
            lift: p.lift.toFixed(2),
            confidence: p.confidence.toFixed(2),
            support: p.support.toFixed(4)
          }))
      }
    }
  }

  /**
   * Build user sessions (baskets) from activity logs
   * Each session = user's activities within the same day, PRESERVING TEMPORAL ORDER
   */
  private async buildUserSessions(
    activityTypes: string[],
    timeWindow?: number
  ): Promise<Map<string, string[]>> {
    const whereClause: any = {
      activityType: { in: activityTypes },
      product: {
        categoryId: { not: null }
      }
    }

    if (timeWindow) {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - timeWindow)
      whereClause.createdAt = { gte: cutoffDate }
    }

    const activities = await this.prisma.userActivityLog.findMany({
      where: whereClause,
      select: {
        userId: true,
        createdAt: true,
        product: {
          select: {
            categoryId: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc' // ✅ CRITICAL: Sort by time to preserve order
      }
    })

    // Group by userId + date to create sessions, PRESERVING ORDER
    const sessions = new Map<string, string[]>()

    activities.forEach((activity) => {
      if (!activity.product?.categoryId) return

      const date = activity.createdAt.toISOString().split('T')[0]
      const sessionKey = `${activity.userId}_${date}`

      if (!sessions.has(sessionKey)) {
        sessions.set(sessionKey, [])
      }

      // ✅ Use array to preserve order, avoid duplicates
      const session = sessions.get(sessionKey)!
      if (!session.includes(activity.product.categoryId)) {
        session.push(activity.product.categoryId)
      }
    })

    return sessions
  }

  /**
   * Calculate support for each category
   */
  private calculateCategoryStats(sessions: Map<string, string[]>): Map<string, number> {
    const categoryFreq = new Map<string, number>()

    sessions.forEach((categories) => {
      // Use Set to count each category only once per session
      const uniqueCategories = new Set(categories)
      uniqueCategories.forEach((categoryId) => {
        categoryFreq.set(categoryId, (categoryFreq.get(categoryId) || 0) + 1)
      })
    })

    return categoryFreq
  }

  /**
   * Mine category pairs and calculate association metrics
   * ✅ FIX: Only create DIRECTIONAL relations based on temporal order
   */
  private mineCategoryPairs(
    sessions: Map<string, string[]>,
    categoryStats: Map<string, number>,
    totalSessions: number
  ): CategoryPairStats[] {
    const pairFreq = new Map<string, number>()

    // Count co-occurrences with TEMPORAL ORDER
    sessions.forEach((categories) => {
      // ✅ Categories are already in temporal order (sorted by createdAt)
      // Generate pairs: if user views [A, B, C], create A→B, A→C, B→C
      for (let i = 0; i < categories.length; i++) {
        for (let j = i + 1; j < categories.length; j++) {
          const earlier = categories[i] // Viewed FIRST
          const later = categories[j] // Viewed AFTER

          // ✅ Only create ONE direction: earlier → later
          const pair = `${earlier}→${later}`
          pairFreq.set(pair, (pairFreq.get(pair) || 0) + 1)
        }
      }
    })

    // Calculate metrics for each pair
    const results: CategoryPairStats[] = []

    pairFreq.forEach((coOccurrenceCount, pairKey) => {
      const [sourceCategory, targetCategory] = pairKey.split('→')

      const supportA = (categoryStats.get(sourceCategory) || 0) / totalSessions
      const supportB = (categoryStats.get(targetCategory) || 0) / totalSessions
      const supportAB = coOccurrenceCount / totalSessions

      // Avoid division by zero
      if (supportA === 0 || supportB === 0) return

      const confidence = supportAB / supportA
      const lift = supportAB / (supportA * supportB)

      results.push({
        sourceCategory,
        targetCategory,
        support: supportAB,
        confidence,
        lift,
        coOccurrenceCount
      })
    })

    return results
  }

  /**
   * Update CategoryRelation table with mined results
   * ✅ Clears all existing relations before inserting new ones
   */
  private async updateCategoryRelationTable(pairs: CategoryPairStats[]): Promise<{ created: number; updated: number }> {
    // ✅ STEP 1: Clear all existing relations to start fresh
    console.log('🗑️  Clearing existing CategoryRelation records...')
    const deleteResult = await this.prisma.categoryRelation.deleteMany({})
    console.log(`✅ Deleted ${deleteResult.count} old relations`)

    // ✅ STEP 2: Insert new relations
    let created = 0

    for (const pair of pairs) {
      try {
        // Determine relation type based on lift strength
        let relationType = 'RELATED'
        if (pair.lift >= 5) {
          relationType = 'COMPATIBLE' // Very strong association
        } else if (pair.lift >= 3) {
          relationType = 'ACCESSORY' // Strong association
        }

        // Create new relation (no need for upsert since we cleared everything)
        await this.prisma.categoryRelation.create({
          data: {
            sourceCategoryId: pair.sourceCategory,
            targetCategoryId: pair.targetCategory,
            relationType,
            lift: pair.lift,
            confidence: pair.confidence,
            support: pair.support
          }
        })

        created++
      } catch (error) {
        console.error(`Error creating pair ${pair.sourceCategory} → ${pair.targetCategory}:`, error)
      }
    }

    return { created, updated: 0 }
  }

  /**
   * Get mining statistics
   */
  async getMiningStats() {
    const [totalActivities, totalCategories, totalRelations, totalSessions] = await Promise.all([
      this.prisma.userActivityLog.count({
        where: {
          product: {
            categoryId: { not: null }
          }
        }
      }),
      this.prisma.category.count({
        where: {
          deletedAt: null
        }
      }),
      this.prisma.categoryRelation.count(),
      this.prisma.userActivityLog.groupBy({
        by: ['userId'],
        _count: true
      })
    ])

    return {
      totalActivities,
      totalCategories,
      totalRelations,
      totalUsers: totalSessions.length,
      avgActivitiesPerUser: totalSessions.length > 0 ? totalActivities / totalSessions.length : 0
    }
  }

  /**
   * Get category relations with pagination
   * Returns all fields with populated category names
   */
  async getCategoryRelations(query: { page?: number; limit?: number }) {
    const page = query.page || 1
    const limit = query.limit || 20
    const skip = (page - 1) * limit

    const [data, totalItems] = await Promise.all([
      this.prisma.categoryRelation.findMany({
        skip,
        take: limit,
        orderBy: {
          lift: 'desc' // Sort by lift (strongest relations first)
        },
        include: {
          sourceCategory: {
            select: {
              id: true,
              name: true,
              logo: true
            }
          },
          targetCategory: {
            select: {
              id: true,
              name: true,
              logo: true
            }
          }
        }
      }),
      this.prisma.categoryRelation.count()
    ])

    const totalPages = Math.ceil(totalItems / limit)

    return {
      data,
      metadata: {
        totalItems,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  }
}
