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
  recommendationType?: 'most_viewed' | 'same_category' | 'related_category' | 'popular' | 'frequently_bought_together'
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
   * ✅ NEW LOGIC:
   * - Check LATEST UserActivityLog to determine recommendation strategy
   * - ADD_TO_CART / CREATE_ORDER: Use CategoryRelation (related categories)
   * - VIEW_PRODUCT: Recommend same category products
   * - No activity: Recommend most viewed products
   *
   * @param userId - The user ID to get recommendations for
   * @param limit - Maximum number of recommendations to return
   * @returns Array of recommended products with scores
   */
  async getRecommendations(userId: string, limit: number = 20): Promise<RecommendationResult[]> {
    // Step 1: Get user's LATEST activity to determine strategy
    const latestActivity = await this.prisma.userActivityLog.findFirst({
      where: {
        userId,
        productId: { not: null }
      },
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        product: {
          select: {
            categoryId: true
          }
        }
      }
    })

    // Step 2: Apply strategy based on latest activity type
    if (!latestActivity) {
      // No activity - Recommend most viewed products
      return this.getMostViewedProducts(limit)
    }

    const { activityType, product } = latestActivity

    if (activityType === ActivityType.VIEW_PRODUCT) {
      // VIEW_PRODUCT: Recommend products in SAME category
      if (!product?.categoryId) {
        return this.getMostViewedProducts(limit)
      }
      return this.getRecommendationsForSameCategory(userId, product.categoryId, limit)
    } else if (activityType === ActivityType.ADD_TO_CART || activityType === ActivityType.CREATE_ORDER) {
      // ADD_TO_CART / CREATE_ORDER: Use CategoryRelation for RELATED categories
      if (!product?.categoryId) {
        return this.getMostViewedProducts(limit)
      }
      return this.getRecommendationsFromCategoryRelation(userId, product.categoryId, limit)
    } else {
      // Fallback for other activity types
      return this.getMostViewedProducts(limit)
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
   * Get recommendations for SAME CATEGORY (used for VIEW_PRODUCT activity)
   * Returns products in the same category, excluding already viewed products
   */
  private async getRecommendationsForSameCategory(
    userId: string,
    categoryId: string,
    limit: number
  ): Promise<RecommendationResult[]> {
    // Get products user has already viewed to exclude them
    const viewedProductIds = await this.prisma.userActivityLog.findMany({
      where: {
        userId,
        activityType: ActivityType.VIEW_PRODUCT,
        productId: { not: null }
      },
      select: {
        productId: true
      },
      take: 100
    })

    const viewedIds = viewedProductIds.map((v) => v.productId).filter(Boolean) as string[]

    // Get products from same category (excluding already viewed)
    const products = await this.prisma.product.findMany({
      where: {
        categoryId,
        id: { notIn: viewedIds },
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
      take: limit * 2
    })

    if (products.length === 0) {
      // Fallback to most viewed if no products in category
      return this.getMostViewedProducts(limit)
    }

    // Score products based on popularity (view count)
    return products
      .map((product) => {
        const productViewCount = product.UserActivityLog.length
        const score = productViewCount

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
   * Get recommendations using CategoryRelation (used for ADD_TO_CART / CREATE_ORDER)
   * Returns products from RELATED categories based on CategoryRelation lift scores
   */
  private async getRecommendationsFromCategoryRelation(
    userId: string,
    sourceCategoryId: string,
    limit: number
  ): Promise<RecommendationResult[]> {
    // Get related categories using CategoryRelation (sorted by lift)
    const categoryRelations = await this.prisma.categoryRelation.findMany({
      where: {
        sourceCategoryId
      },
      orderBy: {
        lift: 'desc'
      },
      include: {
        targetCategory: true
      },
      take: 10 // Get top 10 related categories
    })

    if (categoryRelations.length === 0) {
      // Fallback to same category if no relations found
      return this.getRecommendationsForSameCategory(userId, sourceCategoryId, limit)
    }

    // Get target category IDs weighted by lift
    const targetCategoryWeights = new Map<string, number>()
    categoryRelations.forEach((relation) => {
      targetCategoryWeights.set(relation.targetCategoryId, relation.lift)
    })

    const targetCategoryIds = Array.from(targetCategoryWeights.keys())

    // Get products user has already purchased/added to cart to exclude them
    const excludeProductIds = await this.prisma.userActivityLog.findMany({
      where: {
        userId,
        activityType: { in: [ActivityType.ADD_TO_CART, ActivityType.CREATE_ORDER] },
        productId: { not: null }
      },
      select: {
        productId: true
      },
      take: 100
    })

    const excludeIds = excludeProductIds.map((v) => v.productId).filter(Boolean) as string[]

    // Get products from related categories (excluding already purchased/in cart)
    const products = await this.prisma.product.findMany({
      where: {
        categoryId: { in: targetCategoryIds },
        id: { notIn: excludeIds },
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

    if (products.length === 0) {
      // Fallback to same category if no products found
      return this.getRecommendationsForSameCategory(userId, sourceCategoryId, limit)
    }

    // Score products based on category relation lift and popularity
    return products
      .map((product) => {
        const categoryLift = targetCategoryWeights.get(product.categoryId!) || 0
        const productViewCount = product.UserActivityLog.length
        const score = categoryLift * 100 + productViewCount // Prioritize high-lift relations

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

  /**
   * Get product recommendations based on CategoryRelation (Frequently Bought Together)
   * Uses the productId to find related categories and recommend products from those categories
   * Falls back to popular products if no category relations exist
   * 
   * @param productId - The product ID to get recommendations for
   * @param limit - Maximum number of recommendations to return
   * @returns Array of recommended products with scores
   */
  async getProductRecommendations(productId: string, limit: number = 20): Promise<RecommendationResult[]> {
    // Step 1: Get the product and its category
    const product = await this.prisma.product.findUnique({
      where: {
        id: productId,
        deletedAt: null
      },
      select: {
        id: true,
        categoryId: true
      }
    })

    if (!product || !product.categoryId) {
      // Fallback to popular products if product not found or has no category
      return this.getPopularProducts(limit)
    }

    // Step 2: Get related categories using CategoryRelation (sorted by lift - highest correlation)
    const categoryRelations = await this.prisma.categoryRelation.findMany({
      where: {
        sourceCategoryId: product.categoryId
      },
      orderBy: {
        lift: 'desc'
      },
      include: {
        targetCategory: true
      },
      take: 10 // Get top 10 related categories
    })

    if (categoryRelations.length === 0) {
      // Fallback to popular products if no category relations found
      return this.getPopularProducts(limit)
    }

    // Step 3: Get target category IDs weighted by lift
    const targetCategoryWeights = new Map<string, number>()
    categoryRelations.forEach((relation) => {
      targetCategoryWeights.set(relation.targetCategoryId, relation.lift)
    })

    const targetCategoryIds = Array.from(targetCategoryWeights.keys())

    // Step 4: Get products from related categories (excluding the original product)
    const products = await this.prisma.product.findMany({
      where: {
        categoryId: { in: targetCategoryIds },
        id: { not: productId }, // Exclude the original product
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
        orders: {
          where: {
            status: 'DELIVERED',
            deletedAt: null
          },
          select: {
            id: true
          }
        }
      },
      take: limit * 3
    })

    if (products.length === 0) {
      // Fallback to popular products if no products found in related categories
      return this.getPopularProducts(limit)
    }

    // Step 5: Score products based on category relation lift and order count
    return products
      .map((product) => {
        const categoryLift = targetCategoryWeights.get(product.categoryId!) || 0
        const orderCount = product.orders.length
        // Score = (lift * 100) + order count - prioritize high-lift relations
        const score = categoryLift * 100 + orderCount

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
          recommendationType: 'frequently_bought_together' as const
        }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }
}
