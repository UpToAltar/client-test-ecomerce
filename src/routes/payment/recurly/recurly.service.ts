import { Injectable, BadRequestException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import recurly from 'recurly'
import { CreateRecurlyPaymentBodyType, CreateRecurlyPaymentResType, GetSavedCardsResType } from './recurly.model'
import { RecurlyRepo } from './recurly.repo'
import { AccessTokenPayload } from 'src/shared/types/jwt.type'
import { SharedUserRepository } from 'src/shared/repositories/shared-user.repo'
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets'
import { Server } from 'socket.io'
import { generateRoomPaymentId } from 'src/shared/helpers'
import { PrismaService } from 'src/shared/services/prisma.service'

@Injectable()
@WebSocketGateway({ namespace: 'payment' })
export class RecurlyService {
  @WebSocketServer()
  server: Server

  private client: recurly.Client

  constructor(
    private readonly configService: ConfigService,
    private readonly recurlyRepo: RecurlyRepo,
    private readonly sharedUserRepository: SharedUserRepository,
    private readonly prismaService: PrismaService
  ) {
    this.client = new recurly.Client(this.configService.getOrThrow<string>('RECURLY_API_KEY'), {
      region: 'eu' // hoặc 'us' tùy theo region của bạn
    })
  }

  /**
   * Lấy thông tin thẻ đã lưu của user
   */
  async getSavedCards(user: AccessTokenPayload): Promise<GetSavedCardsResType> {
    try {
      // Lấy thông tin user để có recurly_account_id
      const userInfo = await this.sharedUserRepository.findUnique({ id: user.userId })
      if (!userInfo) {
        throw new BadRequestException('User not found')
      }

      const accountCode = userInfo.recurlyAccountId ? userInfo.recurlyAccountId : `code-${user.userId}`

      console.log('accountCode: ', accountCode)
      if (!accountCode) {
        return []
      }

      const billingInfoList = await this.client.getAccount(accountCode)

      const savedCards = billingInfoList.billingInfo?.paymentMethod

      const result = {
        id: String(billingInfoList.id ?? accountCode),
        updatedAt: billingInfoList.updatedAt ? billingInfoList.updatedAt.toISOString() : null,
        cardType: savedCards?.cardType || null,
        lastFour: savedCards?.lastFour || null,
        expMonth: savedCards?.expMonth || null,
        expYear: savedCards?.expYear || null
      }

      return savedCards ? [result] : []
    } catch (error) {
      if (error.type === 'not_found') {
        return []
      }
      throw new BadRequestException(`Recurly error: ${error.message}`)
    }
  }

  /**
   * Xử lý thanh toán Recurly
   */
  async processPayment(
    paymentData: CreateRecurlyPaymentBodyType,
    user: AccessTokenPayload
  ): Promise<CreateRecurlyPaymentResType> {
    try {
      // Lấy thông tin user và order
      const userInfo = await this.sharedUserRepository.findUnique({ id: user.userId })
      if (!userInfo) {
        throw new BadRequestException('User not found')
      }

      // Tìm order và payment
      const order = await this.prismaService.order.findUnique({
        where: {
          id: paymentData.orderId,
          userId: user.userId
        },
        include: {
          payment: true,
          items: true,
          discounts: true,
          shipping: true
        }
      })

      if (!order) {
        throw new BadRequestException('Order not found')
      }

      if (!order.payment) {
        throw new BadRequestException('Payment not found for this order')
      }

      // Tính toán amount từ order nếu không được cung cấp
      let amount = paymentData.amount
      if (!amount) {
        // Calculate base price from items
        const basePrice = (order.items || []).reduce((sum, sku) => sum + (sku.skuPrice || 0) * (sku.quantity || 0), 0)
        // Calculate discount
        const discountTotal = (order.discounts || []).reduce((sum, d) => sum + d.discountAmount, 0)
        // Calculate shipping fee
        const shippingFee = order.shipping?.shippingFee || 0
        // Total amount
        amount = basePrice - discountTotal + shippingFee
      }

      const accountCode = userInfo.recurlyAccountId || user.userId

      // Chuẩn bị dữ liệu cho createPurchase
      const purchaseData: any = {
        currency: paymentData.currency,
        account: {
          code: accountCode,
          email: userInfo.email,
          firstName: userInfo.name?.split(' ')[0] || 'Customer',
          lastName: userInfo.name?.split(' ').slice(1).join(' ') || ' '
        },
        lineItems: [
          {
            currency: paymentData.currency,
            unitAmount: amount,
            description: paymentData.description || `Đơn hàng #${paymentData.orderId}`,
            quantity: 1,
            type: 'charge',
            productCode: `order-${paymentData.orderId}`
          }
        ],
        collectionMethod: 'automatic'
      }

      // Thêm thông tin thẻ mới nếu có
      if (paymentData.tokenId) {
        purchaseData.account.billingInfo = {
          tokenId: paymentData.tokenId
        }
      }

      // Gọi API Recurly để tạo giao dịch
      const purchase = await this.client.createPurchase(purchaseData)

      // Xử lý kết quả trả về
      let transactionId: string | null = null
      let accountId: string | null = null
      let status = 'failed'

      if (
        purchase.chargeInvoice &&
        purchase.chargeInvoice.transactions &&
        purchase.chargeInvoice.transactions.length > 0
      ) {
        const transaction = purchase.chargeInvoice.transactions[0]
        transactionId = transaction.id ?? null
        status = transaction.status || 'failed'
      }

      if (purchase.chargeInvoice?.account) {
        accountId = purchase.chargeInvoice.account.id ?? null
      }

      // Xử lý theo trạng thái
      if (status === 'success' || status === 'captured') {
        // Thanh toán thành công
        const result = await this.recurlyRepo.processRecurlyPayment(paymentData.orderId, {
          transactionId,
          accountId,
          amount: amount,
          description: paymentData.description
        })

        // Emit success event
        this.server.to(generateRoomPaymentId(result.paymentId)).emit('payment', {
          status: 'success',
          gateway: 'recurly',
          paymentId: result.paymentId
        })

        return {
          message: 'Thanh toán Recurly thành công',
          data: {
            success: true,
            transactionId,
            accountId,
            status
          }
        }
      } else {
        // Thanh toán thất bại
        await this.recurlyRepo.processRecurlyPaymentFailed(paymentData.orderId, {
          error: status,
          transactionId
        })

        return {
          message: 'Thanh toán Recurly thất bại',
          data: {
            success: false,
            transactionId,
            accountId,
            status
          }
        }
      }
    } catch (error) {
      throw new BadRequestException(`Recurly payment failed: ${error.message}`)
    }
  }
}
