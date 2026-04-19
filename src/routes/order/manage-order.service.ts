import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common'
import { OrderRepo } from 'src/routes/order/order.repo'
import { GetManageOrderListQueryType } from 'src/routes/order/order.model'
import { SharedShippingRepository } from 'src/shared/repositories/shared-shipping.repo'
import { PrismaService } from 'src/shared/services/prisma.service'
import { OrderStatusType } from 'src/shared/constants/order.constant'

@Injectable()
export class ManageOrderService {
  private readonly logger = new Logger(ManageOrderService.name)

  constructor(
    private readonly orderRepo: OrderRepo,
    private readonly sharedShippingRepo: SharedShippingRepository,
    private readonly prismaService: PrismaService
  ) {}

  /**
   * List orders - cho Seller xem orders của shop mình, Admin xem tất cả
   */
  async list(params: {
    query: GetManageOrderListQueryType
    roleNameRequest: string
    userIdRequest: string
  }) {
    const { query, roleNameRequest, userIdRequest } = params

    this.logger.log(
      `[MANAGE_ORDER_SERVICE] List orders - Role: ${roleNameRequest}, User: ${userIdRequest}, Query: ${JSON.stringify(query)}`
    )

    // Admin có thể xem tất cả orders
    if (roleNameRequest === 'ADMIN') {
      const result = await this.orderRepo.listForAdmin(query as any)
      return {
        message: 'Lấy danh sách đơn hàng thành công',
        ...result
      }
    }

    // Seller chỉ xem orders của shop mình
    if (roleNameRequest === 'SELLER') {
      // Lấy shopId từ userId (giả sử seller có shopId)
      // TODO: Implement logic lấy shopId từ userId qua SellerRequest
      const shopId = await this.getShopIdByUserId(userIdRequest)

      if (!shopId) {
        throw new ForbiddenException('Bạn chưa có shop để quản lý đơn hàng')
      }

      const result = await this.orderRepo.listByShop(shopId, query as any)
      return {
        message: 'Lấy danh sách đơn hàng thành công',
        ...result
      }
    }

    throw new ForbiddenException('Bạn không có quyền xem danh sách đơn hàng')
  }

  /**
   * Get order detail - cho Seller xem detail order của shop mình, Admin xem tất cả
   */
  async detail(params: { orderId: string; roleNameRequest: string; userIdRequest: string }) {
    const { orderId, roleNameRequest, userIdRequest } = params

    this.logger.log(
      `[MANAGE_ORDER_SERVICE] Get order detail - OrderId: ${orderId}, Role: ${roleNameRequest}, User: ${userIdRequest}`
    )

    // Admin có thể xem tất cả orders
    if (roleNameRequest === 'ADMIN') {
      const order = await this.orderRepo.detailForAdmin(orderId)

      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn hàng')
      }

      return order
    }

    // Seller chỉ xem orders của shop mình
    if (roleNameRequest === 'SELLER') {
      const shopId = await this.getShopIdByUserId(userIdRequest)

      if (!shopId) {
        throw new ForbiddenException('Bạn chưa có shop để quản lý đơn hàng')
      }

      const order = await this.orderRepo.detailByShop(shopId, orderId)

      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn hàng hoặc đơn hàng không thuộc shop của bạn')
      }

      return order
    }

    throw new ForbiddenException('Bạn không có quyền xem chi tiết đơn hàng')
  }

  /**
   * Update order status - cho Seller update orders của shop mình, Admin update tất cả
   */
  async updateStatus(params: {
    orderId: string
    newStatus: OrderStatusType
    roleNameRequest: string
    userIdRequest: string
  }) {
    const { orderId, newStatus, roleNameRequest, userIdRequest } = params

    this.logger.log(
      `[MANAGE_ORDER_SERVICE] Update order status - OrderId: ${orderId}, New Status: ${newStatus}, Role: ${roleNameRequest}, User: ${userIdRequest}`
    )

    // Admin có thể update tất cả orders
    if (roleNameRequest === 'ADMIN') {
      const result = await this.orderRepo.updateOrderStatus(orderId, newStatus, null)
      return {
        message: 'Cập nhật trạng thái đơn hàng thành công',
        data: result
      }
    }

    // Seller chỉ update orders của shop mình
    if (roleNameRequest === 'SELLER') {
      const shopId = await this.getShopIdByUserId(userIdRequest)

      if (!shopId) {
        throw new ForbiddenException('Bạn chưa có shop để quản lý đơn hàng')
      }

      const result = await this.orderRepo.updateOrderStatus(orderId, newStatus, shopId)
      return {
        message: 'Cập nhật trạng thái đơn hàng thành công',
        data: result
      }
    }

    throw new ForbiddenException('Bạn không có quyền cập nhật trạng thái đơn hàng')
  }

  /**
   * Helper: Lấy shopId từ userId
   * Query SellerRequest table để lấy shopId của seller đã được approve
   */
  private async getShopIdByUserId(userId: string): Promise<string | null> {
    try {
      // Query SellerRequest để lấy shopId
      // Chỉ lấy seller request đã được APPROVED
      const sellerRequest = await this.prismaService.sellerRequest.findFirst({
        where: {
          userId,
          status: 'APPROVED'
        },
        select: {
          userId: true // userId trong SellerRequest chính là shopId
        }
      })

      if (!sellerRequest) {
        this.logger.warn(`[MANAGE_ORDER_SERVICE] No approved seller request found for userId: ${userId}`)
        return null
      }

      // Trong schema, userId của SellerRequest chính là shopId
      return sellerRequest.userId
    } catch (error) {
      this.logger.error(`[MANAGE_ORDER_SERVICE] Error getting shopId for userId ${userId}: ${error.message}`)
      return null
    }
  }
}

