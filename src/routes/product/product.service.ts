import { Injectable } from '@nestjs/common'
import { ProductRepo } from 'src/routes/product/product.repo'
import { GetProductsQueryType } from 'src/routes/product/product.model'
import { NotFoundRecordException } from 'src/shared/error'
import { I18nContext } from 'nestjs-i18n'
import { UserActivityEventService } from 'src/shared/services/user-activity-event.service'
import { ActivityType } from '@prisma/client'

@Injectable()
export class ProductService {
  constructor(
    private productRepo: ProductRepo,
    private userActivityEventService: UserActivityEventService
  ) {}

  async list(props: { query: GetProductsQueryType }) {
    const result = await this.productRepo.list({
      page: props.query.page,
      limit: props.query.limit,
      languageId: I18nContext.current()?.lang as string,
      isPublic: true,
      brandIds: props.query.brandIds,
      minPrice: props.query.minPrice,
      maxPrice: props.query.maxPrice,
      categories: props.query.categories,
      name: props.query.name,
      createdById: props.query.createdById,
      orderBy: props.query.orderBy,
      sortBy: props.query.sortBy
    })

    // Get unique seller IDs
    const sellerIds = [...new Set(result.data.map((p: any) => p.createdById).filter(Boolean))]
    
    // Batch fetch product counts for all sellers
    const productCountsMap = await this.productRepo.countByCreatedByBatch(sellerIds)

    // Transform data to add shopInfo
    const dataWithShopInfo = result.data.map((product: any) => {
      const shopInfo = this.buildShopInfoSync(product.createdBy, product.createdById, productCountsMap)
      const { createdBy, ...productWithoutCreatedBy } = product
      return {
        ...productWithoutCreatedBy,
        shopInfo
      }
    })

    return {
      ...result,
      data: dataWithShopInfo
    }
  }

  async getDetail(props: { productId: string; userId?: string }) {
    const product = await this.productRepo.getDetail({
      productId: props.productId,
      isPublic: true
    })
    if (!product) {
      throw NotFoundRecordException
    }

    // Emit event for user activity logging (non-blocking)
    if (props.userId) {
      this.userActivityEventService.emitUserActivity({
        userId: props.userId,
        activityType: ActivityType.VIEW_PRODUCT,
        productId: props.productId
      })
    }

    // Add shopInfo
    const shopInfo = await this.buildShopInfo(product.createdBy, product.createdById)
    const { createdBy, ...productWithoutCreatedBy } = product

    return {
      ...productWithoutCreatedBy,
      shopInfo
    }
  }

  private buildShopInfoSync(createdBy: any, createdById: string, productCountsMap: Map<string, number>) {
    if (!createdBy) {
      return null
    }

    // Get product count from pre-fetched map
    const productsCount = productCountsMap.get(createdById) || 0

    // Use shopName if available, otherwise fallback to name
    const shopName = createdBy.sellerRequests?.[0]?.shopName || createdBy.name || 'Unknown Shop'
    
    // Use avatar if available, otherwise generate from name
    const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(createdBy.name)}&background=random`
     
    return {
      id: createdBy.id,
      name: shopName,
      avatar: avatar,
      productsCount
    }
  }

  private async buildShopInfo(createdBy: any, createdById: string) {
    if (!createdBy) {
      return null
    }

    // Count products by this seller
    const productsCount = await this.productRepo.countByCreatedBy(createdById)

    // Use shopName if available, otherwise fallback to name
    const shopName = createdBy.sellerRequests?.[0]?.shopName || createdBy.name || 'Unknown Shop'
    
    // Use avatar if available, otherwise generate from name
    const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(createdBy.name)}&background=random`
     
    return {
      id: createdBy.id,
      name: shopName,
      avatar: avatar,
      productsCount
    }
  }
}
