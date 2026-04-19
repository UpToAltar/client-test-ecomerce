import { Injectable } from '@nestjs/common'
import { PrismaService } from 'src/shared/services/prisma.service'
import { SharedPaymentRepository } from 'src/shared/repositories/shared-payment.repo'
import { PaymentStatus } from 'src/shared/constants/payment.constant'

@Injectable()
export class RecurlyRepo {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly sharedPaymentRepository: SharedPaymentRepository
  ) {}

  /**
   * Xử lý thanh toán Recurly thành công
   */
  async processRecurlyPayment(orderId: string, recurlyData: any): Promise<{ userId: string; paymentId: number }> {
    // ✅ OPTIMIZATION: Move read queries OUTSIDE transaction to prevent timeout
    // Tìm order và payment
    const order = await this.prismaService.order.findUnique({
      where: { id: orderId },
      include: { payment: true }
    })

    if (!order || !order.payment) {
      throw new Error('Order or payment not found')
    }

    // Lấy TẤT CẢ orders có cùng paymentId (multi-shop case)
    const allOrders = await this.prismaService.order.findMany({
      where: {
        paymentId: order.payment.id,
        status: 'PENDING_PAYMENT' // Chỉ lấy orders chưa thanh toán
      },
      select: { id: true }
    })

    // ✅ Transaction now only contains WRITE operations (fast!)
    await this.prismaService.$transaction(async (tx) => {
      // Update payment với transaction details
      await tx.payment.update({
        where: { id: order.payment.id },
        data: {
          gateway: 'recurly',
          transactionDate: new Date(),
          amountIn: recurlyData.amount,
          amountOut: 0,
          accumulated: 0,
          code: orderId,
          transactionContent: recurlyData.description || `Order ${orderId}`,
          referenceNumber: recurlyData.transactionId,
          status: PaymentStatus.SUCCESS
        }
      })

      // Update TẤT CẢ orders status
      await tx.order.updateMany({
        where: { id: { in: allOrders.map((o) => o.id) } },
        data: { status: 'PENDING_PACKAGING' }
      })
    })

    return { userId: order.userId, paymentId: order.payment.id }
  }

  /**
   * Xử lý thanh toán Recurly thất bại
   */
  async processRecurlyPaymentFailed(orderId: string, _errorData: any): Promise<void> {
    // ✅ OPTIMIZATION: Move read queries OUTSIDE transaction
    const order = await this.prismaService.order.findUnique({
      where: { id: orderId },
      include: { payment: true }
    })

    if (!order || !order.payment) {
      throw new Error('Order or payment not found')
    }

    // Lấy TẤT CẢ orders có cùng paymentId
    const allOrders = await this.prismaService.order.findMany({
      where: {
        paymentId: order.payment.id,
        status: 'PENDING_PAYMENT'
      },
      select: { id: true }
    })

    // ✅ Transaction only contains WRITE operations
    await this.prismaService.$transaction(async (tx) => {
      // Update payment status to failed
      await tx.payment.update({
        where: { id: order.payment.id },
        data: { status: PaymentStatus.FAILED }
      })

      // Update TẤT CẢ orders status
      await tx.order.updateMany({
        where: { id: { in: allOrders.map((o) => o.id) } },
        data: { status: 'CANCELLED' }
      })
    })
  }
}
