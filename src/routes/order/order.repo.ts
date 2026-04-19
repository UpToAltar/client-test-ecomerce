import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { OrderStatus, OrderStatusType, ORDER_STATUS_FLOW } from 'src/shared/constants/order.constant'
import {
  CannotCancelOrderException,
  NotFoundCartItemException,
  OrderNotFoundException,
  OutOfStockSKUException,
  ProductNotFoundException,
  SKUNotBelongToShopException
} from 'src/routes/order/order.error'
import {
  CancelOrderResType,
  CreateOrderBodyType,
  CreateOrderResType,
  GetOrderDetailResType,
  GetOrderListQueryType,
  GetOrderListResType
} from 'src/routes/order/order.model'
import { PaymentStatus } from 'src/shared/constants/payment.constant'
import { VersionConflictException } from 'src/shared/error'
import { isNotFoundPrismaError } from 'src/shared/helpers'
import { PrismaService } from 'src/shared/services/prisma.service'
import { ConfigService } from '@nestjs/config'
import { SharedShippingRepository } from 'src/shared/repositories/shared-shipping.repo'
// import { OrderProducer } from 'src/shared/queue/producer/order.producer'
// import { redlock } from 'src/shared/redis'

@Injectable()
export class OrderRepo {
  private readonly logger = new Logger(OrderRepo.name)

  constructor(
    private readonly prismaService: PrismaService,
    // private orderProducer: OrderProducer, // TODO: Move to OrderService - business orchestration
    private readonly configService: ConfigService, // TODO: Move lock logic to OrderService
    private readonly sharedShippingRepo: SharedShippingRepository
  ) {}

  // ============================================================
  // CORE CRUD METHODS - Repository Pattern Compliant
  // ============================================================

  /**
   * Lấy danh sách orders - Core CRUD (cho User xem đơn hàng của mình)
   */
  async list(userId: string, query: GetOrderListQueryType): Promise<GetOrderListResType> {
    const { page, limit, status } = query
    const skip = (page - 1) * limit
    const take = limit
    const where: Prisma.OrderWhereInput = {
      userId,
      status
    }

    // Đếm tổng số order
    const totalItem$ = this.prismaService.order.count({
      where
    })
    // Lấy list order
    const data$ = await this.prismaService.order.findMany({
      where,
      include: {
        items: true,
        discounts: true, // Thêm discounts để lấy voucher discount
        shipping: {
          select: {
            orderCode: true,
            shippingFee: true
          }
        }
      },
      skip,
      take,
      orderBy: {
        createdAt: 'desc'
      }
    })
    const [data, totalItems] = await Promise.all([data$, totalItem$])

    // Map orderCode và shippingFee từ shipping vào order
    const ordersWithOrderCode = data.map((order) => {
      const { shipping, ...orderWithoutShipping } = order

      // Tính toán giá
      const totalItemCost = (order.items || []).reduce(
        (sum, item) => sum + (item.skuPrice || 0) * (item.quantity || 0),
        0
      )
      const totalShippingFee = shipping?.shippingFee || 0
      const totalVoucherDiscount = (order.discounts || []).reduce(
        (sum, discount) => sum + (discount.discountAmount || 0),
        0
      )
      const totalPayment = totalItemCost + totalShippingFee - totalVoucherDiscount

      // Debug log
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[ORDER_LIST] Order ${order.id.substring(0, 8)}:`, {
          shippingFeeFromDB: shipping?.shippingFee,
          totalShippingFee,
          orderCode: shipping?.orderCode,
          status: order.status
        })
      }

      return {
        ...orderWithoutShipping,
        orderCode: shipping?.orderCode || null,
        totalItemCost,
        totalShippingFee,
        totalVoucherDiscount,
        totalPayment
      }
    })

    return {
      data: ordersWithOrderCode,
      metadata: {
        totalItems,
        page,
        limit,
        totalPages: Math.ceil(totalItems / limit),
        hasNext: page < Math.ceil(totalItems / limit),
        hasPrev: page > 1
      }
    }
  }

  /**
   * Tạo order - Core CRUD (đơn giản, không có discount/shipping logic)
   */
  async create(
    userId: string,
    shops: CreateOrderBodyType['shops']
  ): Promise<{
    paymentId: number
    orders: CreateOrderResType['data']['orders']
  }> {
    // Chuẩn bị dữ liệu ban đầu
    const allBodyCartItemIds = shops.map((item) => item.cartItemIds).flat()
    const skuIds = await this.getSkuIdsFromCartItems(allBodyCartItemIds, userId)

    // Acquire locks cho tất cả SKUs
    const locks = await this.acquireSkuLocks(skuIds)

    try {
      const [paymentId, orders] = await this.createOrdersInTransaction(userId, shops, allBodyCartItemIds)
      return { paymentId, orders }
    } finally {
      await this.releaseLocks(locks)
    }
  }

  // ============================================================
  // BUSINESS LOGIC METHODS - Should be moved to OrderService
  // TODO: Refactor to move business orchestration to Service layer
  // ============================================================

  /**
   * Lấy SKU IDs từ cart items - Core business logic
   */
  private async getSkuIdsFromCartItems(cartItemIds: string[], userId: string): Promise<string[]> {
    const cartItemsForSKUId = await this.prismaService.cartItem.findMany({
      where: {
        id: { in: cartItemIds },
        userId
      },
      select: { skuId: true }
    })
    return cartItemsForSKUId.map((cartItem) => cartItem.skuId)
  }

  /**
   * Acquire locks cho SKUs - Core business logic
   * TODO: Move lock management to OrderService - business orchestration concern
   */
  private async acquireSkuLocks(_skuIds: string[]) {
    try {
      // return Promise.all(skuIds.map((skuId) => redlock.acquire([`lock:sku:${skuId}`], 3000)))
      return []
    } catch (error) {
      this.logger.error('Failed to acquire SKU locks, continuing without locks:', error)
      // Return empty array if Redis is not available - order can still proceed
      return []
    }
  }

  /**
   * Release locks - Core business logic
   * TODO: Move lock management to OrderService - business orchestration concern
   */
  private async releaseLocks(locks: any[]) {
    if (locks.length === 0) {
      return // No locks to release
    }
    try {
      await Promise.all(locks.map((lock) => lock.release().catch(() => {})))
    } catch (error) {
      this.logger.error('Failed to release some locks:', error)
    }
  }

  /**
   * Tạo orders trong transaction - Core business logic
   */
  private async createOrdersInTransaction(
    userId: string,
    shops: CreateOrderBodyType['shops'],
    allBodyCartItemIds: string[]
  ): Promise<[number, CreateOrderResType['data']['orders']]> {
    return this.prismaService.$transaction(async (tx) => {
      // Lấy và validate cart items
      const cartItems = await this.getCartItemsWithDetails(tx, allBodyCartItemIds, userId)
      const cartItemMap = this.validateCartItems(cartItems, allBodyCartItemIds, shops)

      // Tạo payment
      const payment = await this.createPayment(tx)

      // Tạo orders (đơn giản, không có discount logic)
      const orders = await this.createSimpleOrders(tx, shops, cartItemMap, payment.id, userId)

      // Cleanup: xóa cart items và update stock
      await this.cleanupCartAndUpdateStock(tx, allBodyCartItemIds, cartItems)

      // Schedule payment cancellation job
      // TODO: Move queue scheduling to OrderService - business orchestration concern
      // await this.orderProducer.addCancelPaymentJob(payment.id)

      return [payment.id, orders]
    })
  }

  /**
   * Lấy cart items với details - Core business logic
   */
  private async getCartItemsWithDetails(tx: any, cartItemIds: string[], userId: string): Promise<any[]> {
    return tx.cartItem.findMany({
      where: {
        id: { in: cartItemIds },
        userId
      },
      include: {
        sku: {
          include: {
            product: {
              include: {
                brand: true,
                category: true
              }
            }
          }
        }
      }
    })
  }

  /**
   * Tạo payment - Core business logic
   */
  private async createPayment(tx: any) {
    return tx.payment.create({
      data: {
        status: PaymentStatus.PENDING
      }
    })
  }

  /**
   * Tạo orders đơn giản (không có discount logic) - Core business logic
   */
  private async createSimpleOrders(
    tx: any,
    shops: CreateOrderBodyType['shops'],
    cartItemMap: Map<string, any>,
    paymentId: number,
    userId: string
  ): Promise<CreateOrderResType['data']['orders']> {
    const orders: CreateOrderResType['data']['orders'] = []

    for (const item of shops) {
      const order = await this.createSingleOrder(tx, item, cartItemMap, paymentId, userId)
      orders.push(order)
    }

    return orders
  }

  /**
   * Tạo một order - Core business logic
   */
  private async createSingleOrder(
    tx: any,
    orderItem: any,
    cartItemMap: Map<string, any>,
    paymentId: number,
    userId: string
  ) {
    const orderData = {
      userId,
      status: OrderStatus.PENDING_PAYMENT,
      receiver: orderItem.receiver,
      createdById: userId,
      shopId: orderItem.shopId,
      paymentId,
      items: {
        create: orderItem.cartItemIds.map((cartItemId: string) => {
          const cartItem = cartItemMap.get(cartItemId)!
          return {
            productName: cartItem.sku.product.name,
            skuPrice: cartItem.sku.price,
            image: cartItem.sku.image,
            skuId: cartItem.sku.id,
            skuValue: cartItem.sku.value,
            quantity: cartItem.quantity,
            productId: cartItem.sku.product.id
          }
        })
      },
      products: {
        connect: orderItem.cartItemIds.map((cartItemId: string) => {
          const cartItem = cartItemMap.get(cartItemId)!
          return { id: cartItem.sku.product.id }
        })
      }
    }

    return tx.order.create({ data: orderData })
  }

  /**
   * Cleanup cart và update stock - Core business logic
   */
  private async cleanupCartAndUpdateStock(tx: any, cartItemIds: string[], cartItems: any[]) {
    // Xóa cart items
    await tx.cartItem.deleteMany({
      where: {
        id: { in: cartItemIds }
      }
    })

    // Update stock cho từng item
    for (const item of cartItems) {
      await tx.sKU
        .update({
          where: {
            id: item.sku.id,
            updatedAt: item.sku.updatedAt,
            stock: { gte: item.quantity }
          },
          data: {
            stock: { decrement: item.quantity }
          }
        })
        .catch((e) => {
          this.logger.error(`[ORDER_REPO] Lỗi update stock cho SKU ${item.sku.id}: ${e.message}`)
          if (isNotFoundPrismaError(e)) {
            throw VersionConflictException
          }
          throw e
        })
    }
  }

  /**
   * Lấy chi tiết order - Core CRUD (cho User xem đơn hàng của mình)
   */
  async detail(userId: string, orderid: string): Promise<GetOrderDetailResType> {
    const order = await this.prismaService.order.findUnique({
      where: {
        id: orderid,
        userId,
        deletedAt: null
      },
      include: {
        items: true,
        discounts: true,
        shipping: {
          select: {
            orderCode: true,
            shippingFee: true
          }
        }
      }
    })
    if (!order) {
      throw OrderNotFoundException
    }

    // Tính toán tổng giá trị
    const totalItemCost = (order.items || []).reduce(
      (sum, item) => sum + (item.skuPrice || 0) * (item.quantity || 0),
      0
    )
    const totalShippingFee = order.shipping?.shippingFee || 0
    const totalVoucherDiscount = (order.discounts || []).reduce(
      (sum, discount) => sum + (discount.discountAmount || 0),
      0
    )
    const totalPayment = totalItemCost + totalShippingFee - totalVoucherDiscount

    return {
      ...order,
      orderCode: order.shipping?.orderCode || null,
      totalItemCost,
      totalShippingFee,
      totalVoucherDiscount,
      totalPayment
    }
  }

  /**
   * Lấy danh sách orders theo shop (cho Seller xem đơn hàng của shop mình)
   */
  async listByShop(
    shopId: string,
    query: {
      page: number
      limit: number
      status?: OrderStatusType
      startDate?: string
      endDate?: string
      customerName?: string
      orderCode?: string
    }
  ): Promise<any> {
    const { page, limit, status, startDate, endDate, customerName, orderCode } = query
    const skip = (page - 1) * limit
    const take = limit

    const where: Prisma.OrderWhereInput = {
      shopId,
      deletedAt: null,
      status
    }

    // Filter theo ngày
    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) where.createdAt.gte = new Date(startDate)
      if (endDate) where.createdAt.lte = new Date(endDate)
    }

    // Filter theo tên khách hàng
    if (customerName) {
      where.user = {
        name: {
          contains: customerName,
          mode: 'insensitive'
        }
      }
    }

    // Filter theo mã đơn hàng
    if (orderCode) {
      where.id = {
        contains: orderCode,
        mode: 'insensitive'
      }
    }

    // Đếm tổng số order
    const totalItem$ = this.prismaService.order.count({
      where
    })

    // Lấy list order với thông tin user và shipping
    const data$ = await this.prismaService.order.findMany({
      where,
      include: {
        items: true,
        discounts: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        },
        shipping: {
          select: {
            orderCode: true,
            shippingFee: true
          }
        }
      },
      skip,
      take,
      orderBy: {
        createdAt: 'desc'
      }
    })

    const [data, totalItems] = await Promise.all([data$, totalItem$])
    const totalPages = Math.ceil(totalItems / limit)

    // Map orderCode và tính toán pricing
    const ordersWithOrderCode = data.map((order) => {
      const { shipping, ...orderWithoutShipping } = order

      const totalItemCost = (order.items || []).reduce(
        (sum, item) => sum + (item.skuPrice || 0) * (item.quantity || 0),
        0
      )
      const totalShippingFee = shipping?.shippingFee || 0
      const totalVoucherDiscount = (order.discounts || []).reduce(
        (sum, discount) => sum + (discount.discountAmount || 0),
        0
      )
      const totalPayment = totalItemCost + totalShippingFee - totalVoucherDiscount

      return {
        ...orderWithoutShipping,
        orderCode: shipping?.orderCode || null,
        totalItemCost,
        totalShippingFee,
        totalVoucherDiscount,
        totalPayment
      }
    })

    return {
      data: ordersWithOrderCode,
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

  /**
   * Lấy danh sách orders cho admin (có thể xem tất cả orders)
   */
  async listForAdmin(query: {
    page: number
    limit: number
    status?: OrderStatusType
    startDate?: string
    endDate?: string
    customerName?: string
    orderCode?: string
  }): Promise<any> {
    const { page, limit, status, startDate, endDate, customerName, orderCode } = query
    const skip = (page - 1) * limit
    const take = limit

    const where: Prisma.OrderWhereInput = {
      deletedAt: null,
      status
    }

    // Filter theo ngày
    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) where.createdAt.gte = new Date(startDate)
      if (endDate) where.createdAt.lte = new Date(endDate)
    }

    // Filter theo tên khách hàng
    if (customerName) {
      where.user = {
        name: {
          contains: customerName,
          mode: 'insensitive'
        }
      }
    }

    // Filter theo mã đơn hàng
    if (orderCode) {
      where.id = {
        contains: orderCode,
        mode: 'insensitive'
      }
    }

    // Đếm tổng số order
    const totalItem$ = this.prismaService.order.count({
      where
    })

    // Lấy list order với thông tin user và shipping
    const data$ = await this.prismaService.order.findMany({
      where,
      include: {
        items: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        },
        shipping: {
          select: {
            orderCode: true
          }
        }
      },
      skip,
      take,
      orderBy: {
        createdAt: 'desc'
      }
    })

    const [data, totalItems] = await Promise.all([data$, totalItem$])
    const totalPages = Math.ceil(totalItems / limit)

    // Tính toán pricing cho từng order (tương tự như method list())
    const ordersWithPricing = await Promise.all(
      data.map(async (order) => {
        try {
          // Lấy shipping info để tính pricing
          const orderShipping = await this.prismaService.orderShipping.findUnique({
            where: { orderId: order.id },
            select: { shippingFee: true, codAmount: true }
          })

          // Tính toán giá trực tiếp từ order items
          const totalItemCost = (order.items || []).reduce((sum, item) => {
            return sum + (item.skuPrice || 0) * (item.quantity || 0)
          }, 0)

          const totalShippingFee = orderShipping?.shippingFee || 0

          // Tính totalVoucherDiscount từ pricing logic
          let totalVoucherDiscount = 0
          if (orderShipping && orderShipping.codAmount && orderShipping.codAmount > 0) {
            // Với COD orders: totalPayment = codAmount
            const expectedTotalPayment = orderShipping.codAmount
            const calculatedVoucherDiscount = totalItemCost + totalShippingFee - expectedTotalPayment

            // Chỉ áp dụng nếu voucher discount hợp lý (> 0 và < totalItemCost)
            if (calculatedVoucherDiscount > 0 && calculatedVoucherDiscount < totalItemCost) {
              totalVoucherDiscount = calculatedVoucherDiscount
            }
          }

          const totalPayment = totalItemCost + totalShippingFee - totalVoucherDiscount

          return {
            ...order,
            orderCode: order.shipping?.orderCode || null,
            totalItemCost,
            totalShippingFee,
            totalVoucherDiscount,
            totalPayment
          }
        } catch (_error) {
          // Nếu có lỗi, trả về với giá trị mặc định
          const totalItemCost = (order.items || []).reduce((sum, item) => {
            return sum + (item.skuPrice || 0) * (item.quantity || 0)
          }, 0)

          return {
            ...order,
            orderCode: order.shipping?.orderCode || null,
            totalItemCost,
            totalShippingFee: 0,
            totalVoucherDiscount: 0,
            totalPayment: totalItemCost
          }
        }
      })
    )

    return {
      data: ordersWithPricing,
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

  /**
   * Lấy chi tiết order theo shop (cho Seller xem đơn hàng của shop mình)
   */
  async detailByShop(shopId: string, orderId: string): Promise<any> {
    const order = await this.prismaService.order.findUnique({
      where: {
        id: orderId,
        shopId,
        deletedAt: null
      },
      include: {
        items: true,
        discounts: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        },
        shipping: {
          select: {
            orderCode: true,
            shippingFee: true
          }
        }
      }
    })

    if (!order) {
      return null
    }

    // Tính toán tổng giá trị
    const totalItemCost = (order.items || []).reduce(
      (sum, item) => sum + (item.skuPrice || 0) * (item.quantity || 0),
      0
    )
    const totalShippingFee = order.shipping?.shippingFee || 0
    const totalVoucherDiscount = (order.discounts || []).reduce(
      (sum, discount) => sum + (discount.discountAmount || 0),
      0
    )
    const totalPayment = totalItemCost + totalShippingFee - totalVoucherDiscount

    return {
      ...order,
      orderCode: order.shipping?.orderCode || null,
      totalItemCost,
      totalShippingFee,
      totalVoucherDiscount,
      totalPayment
    }
  }

  /**
   * Lấy chi tiết order cho admin (có thể xem tất cả orders)
   */
  async detailForAdmin(orderId: string): Promise<any> {
    const order = await this.prismaService.order.findUnique({
      where: {
        id: orderId,
        deletedAt: null
      },
      include: {
        items: true,
        discounts: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        },
        shipping: {
          select: {
            orderCode: true,
            shippingFee: true
          }
        }
      }
    })

    if (!order) {
      return null
    }

    // Tính toán tổng giá trị
    const totalItemCost = (order.items || []).reduce(
      (sum, item) => sum + (item.skuPrice || 0) * (item.quantity || 0),
      0
    )
    const totalShippingFee = order.shipping?.shippingFee || 0
    const totalVoucherDiscount = (order.discounts || []).reduce(
      (sum, discount) => sum + (discount.discountAmount || 0),
      0
    )
    const totalPayment = totalItemCost + totalShippingFee - totalVoucherDiscount

    return {
      ...order,
      orderCode: order.shipping?.orderCode || null,
      totalItemCost,
      totalShippingFee,
      totalVoucherDiscount,
      totalPayment
    }
  }

  /**
   * Hủy order - Core CRUD
   */
  async cancel(userId: string, orderId: string): Promise<CancelOrderResType> {
    this.logger.log(`[ORDER_REPO] Start cancel order: ${orderId} for user: ${userId}`)

    try {
      this.logger.log(`[ORDER_REPO] Find order in database...`)
      const order = await this.prismaService.order.findUniqueOrThrow({
        where: {
          id: orderId,
          userId,
          deletedAt: null
        }
      })

      this.logger.log(`[ORDER_REPO] Order found: ${JSON.stringify(order, null, 2)}`)
      this.logger.log(`[ORDER_REPO] Order status: ${order.status}`)

      // Kiểm tra xem status hiện tại có thể hủy được không
      const cancellableStatuses: OrderStatusType[] = [
        OrderStatus.PENDING_PAYMENT,
        OrderStatus.PENDING_PACKAGING,
        OrderStatus.PICKUPED,
        OrderStatus.PENDING_DELIVERY
      ]

      if (!cancellableStatuses.includes(order.status as OrderStatusType)) {
        this.logger.warn(`[ORDER_REPO] Không thể hủy order với status: ${order.status}`)
        throw CannotCancelOrderException
      }

      // Kiểm tra xem order đã có GHN order chưa
      this.logger.log(`[ORDER_REPO] Kiểm tra OrderShipping cho order: ${orderId}`)
      const orderShipping = await this.prismaService.orderShipping.findUnique({
        where: { orderId },
        select: { orderCode: true, status: true }
      })

      this.logger.log(`[ORDER_REPO] OrderShipping found: ${JSON.stringify(orderShipping, null, 2)}`)

      // Nếu có GHN order, cần hủy trên GHN system trước
      if (orderShipping?.orderCode && orderShipping.status === 'CREATED') {
        try {
          // Hủy đơn hàng GHN
          const cancelResult = await this.sharedShippingRepo.cancelGHNOrderForOrder(orderId)
          this.logger.log(`[ORDER_REPO] Kết quả hủy đơn hàng GHN: ${JSON.stringify(cancelResult, null, 2)}`)

          // Update OrderShipping status thành FAILED
          await this.sharedShippingRepo.updateOrderShippingStatusForCancellation(
            orderId,
            'FAILED',
            'Order cancelled by user - GHN order cancelled'
          )
        } catch (error) {
          this.logger.error(`[ORDER_REPO] Lỗi khi xử lý OrderShipping: ${error.message}`)
          // Tiếp tục hủy local order ngay cả khi có lỗi
        }
      }

      const updatedOrder = await this.prismaService.order.update({
        where: {
          id: orderId,
          userId,
          deletedAt: null
        },
        data: {
          status: OrderStatus.CANCELLED,
          updatedById: userId
        }
      })

      // Thêm orderCode vào response
      const orderWithOrderCode = {
        ...updatedOrder,
        orderCode: orderShipping?.orderCode || null
      }

      return orderWithOrderCode
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw OrderNotFoundException
      }
      throw error
    }
  }

  /**
   * Validate cart items và trả về cartItemMap - Core business logic
   * TODO: Move complex business validation to OrderService
   * Repository should focus on data access, not business rules
   */
  private validateCartItems(
    cartItems: any[],
    allBodyCartItemIds: string[],
    shops: CreateOrderBodyType['shops']
  ): Map<string, any> {
    // 1. Kiểm tra xem tất cả cartItemIds có tồn tại trong cơ sở dữ liệu hay không
    if (cartItems.length !== allBodyCartItemIds.length) {
      throw NotFoundCartItemException
    }

    // 2. Kiểm tra số lượng mua có lớn hơn số lượng tồn kho hay không
    const isOutOfStock = cartItems.some((item) => {
      return item.sku.stock < item.quantity
    })
    if (isOutOfStock) {
      throw OutOfStockSKUException
    }

    // 3. Kiểm tra xem tất cả sản phẩm mua có sản phẩm nào bị xóa hay ẩn không
    const isExistNotReadyProduct = cartItems.some(
      (item) =>
        item.sku.product.deletedAt !== null ||
        item.sku.product.publishedAt === null ||
        item.sku.product.publishedAt > new Date()
    )
    if (isExistNotReadyProduct) {
      throw ProductNotFoundException
    }

    // 4. Kiểm tra xem các skuId trong cartItem gửi lên có thuộc về shopid gửi lên không
    const cartItemMap = new Map<string, any>()
    cartItems.forEach((item) => {
      cartItemMap.set(item.id, item)
    })

    const isValidShop = shops.every((item) =>
      item.cartItemIds.every((cartItemId) => {
        const cartItem = cartItemMap.get(cartItemId)!
        return item.shopId === cartItem.sku.createdById
      })
    )

    if (!isValidShop) {
      throw SKUNotBelongToShopException
    }

    return cartItemMap
  }

  /**
   * Update order status với validation
   * @param orderId - ID của order cần update
   * @param newStatus - Status mới
   * @param shopId - ID của shop (null nếu là admin)
   */
  async updateOrderStatus(orderId: string, newStatus: OrderStatusType, shopId: string | null) {
    this.logger.log(
      `[ORDER_REPO] Update order status: ${orderId}, new status: ${newStatus}, shopId: ${shopId || 'ADMIN'}`
    )

    try {
      // Build where clause
      const whereClause: any = {
        id: orderId,
        deletedAt: null
      }

      // Nếu không phải admin (shopId !== null), chỉ cho phép update orders của shop mình
      if (shopId !== null) {
        whereClause.shopId = shopId
      }

      // 1. Lấy order hiện tại
      const order = await this.prismaService.order.findUniqueOrThrow({
        where: whereClause,
        include: {
          shipping: {
            select: {
              orderCode: true
            }
          }
        }
      })

      this.logger.log(`[ORDER_REPO] Current order status: ${order.status}`)

      // 2. Validate status transition - DISABLED: Allow any status change
      // const currentStatus = order.status as OrderStatusType
      // const validTransitions: readonly OrderStatusType[] | undefined = ORDER_STATUS_FLOW.VALID_TRANSITIONS[currentStatus]

      // if (!validTransitions || !validTransitions.includes(newStatus)) {
      //   throw new BadRequestException(
      //     `Không thể chuyển từ trạng thái ${currentStatus} sang ${newStatus}. Các trạng thái hợp lệ: ${validTransitions?.join(', ') || 'Không có'}`
      //   )
      // }

      // 3. Update order status
      const updatedOrder = await this.prismaService.order.update({
        where: { id: orderId },
        data: {
          status: newStatus as OrderStatusType
        }
      })

      this.logger.log(`[ORDER_REPO] Order status updated successfully: ${orderId} -> ${newStatus}`)

      // 4. Return order with orderCode
      return {
        ...updatedOrder,
        orderCode: order.shipping?.orderCode || null
      }
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new NotFoundException('Không tìm thấy đơn hàng hoặc bạn không có quyền cập nhật đơn hàng này')
      }
      throw error
    }
  }

  /**
   * Lấy order với products để log activity
   */
  async getOrderWithProducts(orderId: string) {
    return this.prismaService.order.findUnique({
      where: {
        id: orderId,
        deletedAt: null
      },
      select: {
        id: true,
        products: {
          select: {
            id: true
          }
        }
      }
    })
  }

  /**
   * Cập nhật trạng thái nhiều orders cùng lúc
   */
  async updateMultipleOrdersStatus(orderIds: string[], status: OrderStatusType) {
    return this.prismaService.order.updateMany({
      where: {
        id: { in: orderIds },
        deletedAt: null
      },
      data: {
        status
      }
    })
  }

  /**
   * Get daily revenue statistics for a shop
   * Groups orders by date and calculates revenue metrics
   */
  async getDailyRevenueByShop(
    shopId: string,
    startDate: Date,
    endDate: Date,
    categoryId?: string
  ): Promise<
    {
      date: string
      totalRevenue: number
      totalOrders: number
      deliveredOrders: number
    }[]
  > {
    // Build where clause
    const where: Prisma.OrderWhereInput = {
      shopId,
      deletedAt: null,
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    }

    // Add category filter if provided
    if (categoryId) {
      where.products = {
        some: {
          categoryId
        }
      }
    }

    // Get all orders in the date range
    const orders = await this.prismaService.order.findMany({
      where,
      include: {
        items: true,
        discounts: true,
        shipping: {
          select: {
            shippingFee: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    // Group orders by date
    const dailyRevenueMap = new Map<
      string,
      {
        totalRevenue: number
        totalOrders: number
        deliveredOrders: number
      }
    >()

    orders.forEach((order) => {
      // Format date as YYYY-MM-DD
      const dateStr = order.createdAt.toISOString().split('T')[0]

      // Calculate order revenue
      const itemCost = order.items.reduce((sum, item) => sum + item.skuPrice * item.quantity, 0)
      const shippingFee = order.shipping?.shippingFee || 0
      const voucherDiscount = order.discounts.reduce((sum, discount) => sum + discount.discountAmount, 0)
      const orderRevenue = itemCost + shippingFee - voucherDiscount

      // Get or create daily stats
      if (!dailyRevenueMap.has(dateStr)) {
        dailyRevenueMap.set(dateStr, {
          totalRevenue: 0,
          totalOrders: 0,
          deliveredOrders: 0
        })
      }

      const dailyStats = dailyRevenueMap.get(dateStr)!
      dailyStats.totalOrders++

      dailyStats.totalRevenue += orderRevenue
      dailyStats.deliveredOrders++
    })

    // Convert map to array and fill missing dates
    const result: {
      date: string
      totalRevenue: number
      totalOrders: number
      deliveredOrders: number
    }[] = []

    // Fill all dates in range (even if no orders)
    const currentDate = new Date(startDate)
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0]
      const stats = dailyRevenueMap.get(dateStr) || {
        totalRevenue: 0,
        totalOrders: 0,
        deliveredOrders: 0
      }

      result.push({
        date: dateStr,
        ...stats
      })

      currentDate.setDate(currentDate.getDate() + 1)
    }

    return result
  }
}
