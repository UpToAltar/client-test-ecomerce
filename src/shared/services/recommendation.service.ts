import { Injectable } from '@nestjs/common'
import { ActivityType } from '@prisma/client'
import { PrismaService } from 'src/shared/services/prisma.service'
import { UserActivityRepository } from 'src/shared/repositories/user-activity.repo'

interface ProductScore {
  productId: string
  score: number
}

export interface RecommendationResult {
  id: string
  name: string
  description: string
  basePrice: number
  virtualPrice: number
  images: string[]
  categoryId: string | null
  brandId: string
  score: number
  recommendationType?: 'most_viewed' | 'same_category' | 'related_category' | 'popular'
  brand: {
    id: string
    name: string
    logo: string
  }
  category: {
    id: string
    name: string
  } | null
}

@Injectable()
export class RecommendationService {
  // Weight configuration for different activity types
  private readonly activityWeights = {
    [ActivityType.VIEW_PRODUCT]: 1,
    [ActivityType.ADD_TO_CART]: 3,
    [ActivityType.CREATE_ORDER]: 5,
    [ActivityType.REMOVE_FROM_CART]: -1
  }

  // Weight configuration for similarity features
  private readonly featureWeights = {
    category: 0.4,
    brand: 0.3,
    priceRange: 0.2,
    recentActivity: 0.1
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly userActivityRepo: UserActivityRepository
  ) {}

  /**
   * Get personalized product recommendations for a user using rule-based filtering
   * Rules:
   * 1. New user (no views): Recommend most viewed products
   * 2. User hasn't purchased: Recommend products in same categories as viewed
   * 3. User has purchased: Recommend related category products based on recent purchase
   *
   * @param userId - The user ID to get recommendations for
   * @param limit - Maximum number of recommendations to return
   * @returns Array of recommended products with scores
   */
  async getRecommendations(userId: string, limit: number = 20): Promise<RecommendationResult[]> {
    // Step 1: Get user's activity history
    const userActivities = await this.userActivityRepo.findByUserId(userId, 200)

    // Step 2: Check if user has any orders
    const hasOrders = userActivities.some((a) => a.activityType === ActivityType.CREATE_ORDER)

    // Step 3: Apply rule-based recommendation strategy
    if (userActivities.length === 0) {
      // Rule 1: New user - Recommend most viewed products
      return this.getMostViewedProducts(limit)
    } else if (!hasOrders) {
      // Rule 2: User hasn't purchased - Recommend products in same category as viewed
      return this.getRecommendationsForNonBuyers(userId, userActivities, limit)
    } else {
      // Rule 3: User has purchased - Recommend related category products
      return this.getRecommendationsForBuyers(userId, userActivities, limit)
    }
  }

  /**
   * Rule 1: Get most viewed products for new users
   * Returns products with the highest VIEW_PRODUCT activity count
   */
  private async getMostViewedProducts(limit: number): Promise<RecommendationResult[]> {
    // Get view counts for all products
    const viewCounts = await this.prisma.userActivityLog.groupBy({
      by: ['productId'],
      where: {
        activityType: ActivityType.VIEW_PRODUCT,
        productId: { not: null }
      },
      _count: {
        productId: true
      },
      orderBy: {
        _count: {
          productId: 'desc'
        }
      },
      take: limit * 2 // Get more to filter out deleted/unpublished products
    })

    const productIds = viewCounts.map((v) => v.productId).filter((id): id is string => id !== null)

    if (productIds.length === 0) {
      // Fallback to popular products by orders
      return this.getPopularProducts(limit)
    }

    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        deletedAt: null,
        publishedAt: { not: null, lte: new Date() }
      },
      select: {
        id: true,
        name: true,
        description: true,
        basePrice: true,
        virtualPrice: true,
        images: true,
        categoryId: true,
        brandId: true,
        brand: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        },
        category: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    // Map products with view counts as scores
    const viewCountMap = new Map(viewCounts.map((v) => [v.productId, v._count.productId]))

    return products
      .map((product) => ({
        ...product,
        score: viewCountMap.get(product.id) || 0,
        recommendationType: 'most_viewed' as const
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }

  /**
   * Rule 2: Get recommendations for users who haven't purchased yet
   * Returns products in the same categories as what the user has viewed
   */
  private async getRecommendationsForNonBuyers(
    userId: string,
    activities: any[],
    limit: number
  ): Promise<RecommendationResult[]> {
    // Get categories from viewed products
    const viewedActivities = activities.filter(
      (a) => a.activityType === ActivityType.VIEW_PRODUCT && a.product?.categoryId
    )

    if (viewedActivities.length === 0) {
      // Fallback to most viewed products
      return this.getMostViewedProducts(limit)
    }

    // Count views per category to prioritize
    const categoryViewCounts = new Map<string, number>()
    const viewedProductIds = new Set<string>()

    viewedActivities.forEach((activity) => {
      if (activity.product?.categoryId) {
        const count = categoryViewCounts.get(activity.product.categoryId) || 0
        categoryViewCounts.set(activity.product.categoryId, count + 1)
      }
      if (activity.productId) {
        viewedProductIds.add(activity.productId)
      }
    })

    const categoryIds = Array.from(categoryViewCounts.keys())

    // Get products from these categories (excluding already viewed)
    const products = await this.prisma.product.findMany({
      where: {
        categoryId: { in: categoryIds },
        id: { notIn: Array.from(viewedProductIds) },
        deletedAt: null,
        publishedAt: { not: null, lte: new Date() }
      },
      select: {
        id: true,
        name: true,
        description: true,
        basePrice: true,
        virtualPrice: true,
        images: true,
        categoryId: true,
        brandId: true,
        brand: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        },
        category: {
          select: {
            id: true,
            name: true
          }
        },
        UserActivityLog: {
          where: {
            activityType: ActivityType.VIEW_PRODUCT
          },
          select: {
            id: true
          }
        }
      },
      take: limit * 3
    })

    // Score products based on category preference and view count
    return products
      .map((product) => {
        const categoryScore = categoryViewCounts.get(product.categoryId!) || 0
        const productViewCount = product.UserActivityLog.length
        const score = categoryScore * 10 + productViewCount // Prioritize user's preferred categories

        return {
          id: product.id,
          name: product.name,
          description: product.description,
          basePrice: product.basePrice,
          virtualPrice: product.virtualPrice,
          images: product.images,
          categoryId: product.categoryId,
          brandId: product.brandId,
          brand: product.brand,
          category: product.category,
          score,
          recommendationType: 'same_category' as const
        }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }

  /**
   * Rule 3: Get recommendations for users who have purchased
   * Uses the most recent purchase to recommend related category products via CategoryRelation
   */
  private async getRecommendationsForBuyers(
    userId: string,
    activities: any[],
    limit: number
  ): Promise<RecommendationResult[]> {
    // Get the most recent order activity
    const orderActivities = activities
      .filter((a) => a.activityType === ActivityType.CREATE_ORDER && a.product?.categoryId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    if (orderActivities.length === 0) {
      // Fallback to same category recommendations
      return this.getRecommendationsForNonBuyers(userId, activities, limit)
    }

    // Get categories from recent orders (last 5 orders)
    const recentOrderCategories = orderActivities
      .slice(0, 5)
      .map((a) => a.product.categoryId)
      .filter(Boolean)

    // Get related categories using CategoryRelation
    const categoryRelations = await this.prisma.categoryRelation.findMany({
      where: {
        sourceCategoryId: { in: recentOrderCategories }
      },
      orderBy: {
        lift: 'desc'
      },
      include: {
        targetCategory: true
      },
      take: 20
    })

    if (categoryRelations.length === 0) {
      // Fallback to same category recommendations
      return this.getRecommendationsForNonBuyers(userId, activities, limit)
    }

    // Get target category IDs weighted by relation weight
    const targetCategoryWeights = new Map<string, number>()
    categoryRelations.forEach((relation) => {
      const existing = targetCategoryWeights.get(relation.targetCategoryId) || 0
      targetCategoryWeights.set(relation.targetCategoryId, existing + relation.lift)
    })

    const targetCategoryIds = Array.from(targetCategoryWeights.keys())

    // Get products from related categories (excluding already purchased)
    const purchasedProductIds = new Set(
      activities.filter((a) => a.activityType === ActivityType.CREATE_ORDER && a.productId).map((a) => a.productId!)
    )

    const products = await this.prisma.product.findMany({
      where: {
        categoryId: { in: targetCategoryIds },
        id: { notIn: Array.from(purchasedProductIds) },
        deletedAt: null,
        publishedAt: { not: null, lte: new Date() }
      },
      select: {
        id: true,
        name: true,
        description: true,
        basePrice: true,
        virtualPrice: true,
        images: true,
        categoryId: true,
        brandId: true,
        brand: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        },
        category: {
          select: {
            id: true,
            name: true
          }
        },
        UserActivityLog: {
          where: {
            activityType: ActivityType.VIEW_PRODUCT
          },
          select: {
            id: true
          }
        }
      },
      take: limit * 3
    })

    // Score products based on category relation weight and popularity
    return products
      .map((product) => {
        const categoryWeight = targetCategoryWeights.get(product.categoryId!) || 0
        const productViewCount = product.UserActivityLog.length
        const score = categoryWeight * 100 + productViewCount

        return {
          id: product.id,
          name: product.name,
          description: product.description,
          basePrice: product.basePrice,
          virtualPrice: product.virtualPrice,
          images: product.images,
          categoryId: product.categoryId,
          brandId: product.brandId,
          brand: product.brand,
          category: product.category,
          score,
          recommendationType: 'related_category' as const
        }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }

  /**
   * Get popular products (fallback method)
   */
  private async getPopularProducts(limit: number): Promise<RecommendationResult[]> {
    const products = await this.prisma.product.findMany({
      where: {
        deletedAt: null,
        publishedAt: {
          lte: new Date(),
          not: null
        }
      },
      select: {
        id: true,
        name: true,
        description: true,
        basePrice: true,
        virtualPrice: true,
        images: true,
        categoryId: true,
        brandId: true,
        brand: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        },
        category: {
          select: {
            id: true,
            name: true
          }
        },
        orders: {
          select: {
            id: true
          }
        }
      },
      take: 100
    })

    // Sort by number of orders (popularity)
    return products
      .map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        virtualPrice: product.virtualPrice,
        images: product.images,
        categoryId: product.categoryId,
        brandId: product.brandId,
        brand: product.brand,
        category: product.category,
        score: product.orders.length,
        recommendationType: 'popular' as const
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }
}
