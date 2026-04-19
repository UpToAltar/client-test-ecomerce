import { Injectable } from '@nestjs/common'
import { CartRepo } from './cart.repo'
import { AddToCartBodyType, DeleteCartBodyType, UpdateCartItemBodyType } from 'src/routes/cart/cart.model'
import { PaginationQueryType } from 'src/shared/models/request.model'
import { UserActivityEventService } from 'src/shared/services/user-activity-event.service'
import { ActivityType } from '@prisma/client'

@Injectable()
export class CartService {
  constructor(
    private readonly cartRepo: CartRepo,
    private readonly userActivityEventService: UserActivityEventService
  ) {}

  getCart(userId: string, query: PaginationQueryType) {
    return this.cartRepo.list2({
      userId,
      page: query.page,
      limit: query.limit
    })
  }

  async addToCart(userId: string, body: AddToCartBodyType) {
    const cartItem = await this.cartRepo.create(userId, body)

    // Query productId from skuId for activity logging
    const sku = await this.cartRepo.getSKUWithProduct(body.skuId)

    // Emit event for user activity logging (non-blocking)
    if (sku?.productId) {
      this.userActivityEventService.emitUserActivity({
        userId,
        activityType: ActivityType.ADD_TO_CART,
        skuId: body.skuId,
        productId: sku.productId
      })
    }

    return cartItem
  }

  updateCartItem({ userId, body, cartItemId }: { userId: string; cartItemId: string; body: UpdateCartItemBodyType }) {
    return this.cartRepo.update({
      userId,
      body,
      cartItemId
    })
  }

  async deleteCart(userId: string, body: DeleteCartBodyType) {
    // Query productIds and skuIds from cartItemIds before deletion
    const cartItems = await this.cartRepo.getCartItemsWithSKU(userId, body.cartItemIds)

    const { count } = await this.cartRepo.delete(userId, body)

    // Emit event for user activity logging (non-blocking)
    // Log removal for each cart item with its productId and skuId
    cartItems.forEach((cartItem) => {
      this.userActivityEventService.emitUserActivity({
        userId,
        activityType: ActivityType.REMOVE_FROM_CART,
        skuId: cartItem.skuId,
        productId: cartItem.sku.productId
      })
    })

    return {
      message: `${count} item(s) deleted from cart`
    }
  }
}
