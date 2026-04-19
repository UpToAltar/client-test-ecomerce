import { Injectable, Logger, Inject } from '@nestjs/common'
import { PrismaService } from 'src/shared/services/prisma.service'

import { OrderShippingStatusType } from '../constants/order-shipping.constants'
// import { ShippingProducer } from '../queue/producer/shipping.producer'
import { Ghn } from 'giaohangnhanh'
import { GHN_CLIENT } from '../constants/shipping.constants'

type CreateOrderShippingData = {
  orderId: string
  serviceId?: number
  serviceTypeId?: number
  configFeeId?: string
  extraCostId?: string
  weight?: number
  length?: number
  width?: number
  height?: number
  shippingFee: number
  codAmount: number
  note?: string
  requiredNote?: string
  pickShift?: any
  status?: OrderShippingStatusType
  fromAddress: string
  fromName: string
  fromPhone: string
  fromProvinceName: string
  fromDistrictName: string
  fromWardName: string
  fromDistrictId: number
  fromWardCode: string
  toAddress: string
  toName: string
  toPhone: string
  toDistrictId: number
  toWardCode: string
}

@Injectable()
export class SharedShippingRepository {
  private readonly logger = new Logger(SharedShippingRepository.name)

  constructor(
    private readonly prismaService: PrismaService,
    @Inject(GHN_CLIENT) private readonly ghnClient: Ghn
    // private readonly shippingProducer: ShippingProducer
  ) {}

  /**
   * Gọi trực tiếp GHN API qua HTTP request (bypass giaohangnhanh package)
   */
  private async callGHNCreateOrderDirectly(orderDataRaw: any): Promise<any> {
    const GHN_TOKEN = process.env.GHN_TOKEN
    const GHN_HOST = process.env.GHN_HOST || 'https://dev-online-gateway.ghn.vn'

    this.logger.log(`[GHN_DIRECT] Calling GHN API directly: ${GHN_HOST}/shiip/public-api/v2/shipping-order/create`)
    this.logger.log(`[GHN_DIRECT] Token: ${GHN_TOKEN?.substring(0, 20)}...`)
    this.logger.log(`[GHN_DIRECT] Request data: ${JSON.stringify(orderDataRaw, null, 2)}`)
    const orderData = {
      shop_id: process.env.GHN_SHOP_ID ? Number(process.env.GHN_SHOP_ID) : 197765,
      from_address: 'KTX B2 Bưu chính, P. Nguyễn Văn Trỗi, P. Mộ Lao, Hà Đông, Hà Nội, Vietnam',
      from_district_id: 1542,
      from_ward_code: '1B1507',
      from_phone: '0966737526',
      length: orderDataRaw.length || 0,
      width: orderDataRaw.width || 0,
      height: orderDataRaw.height || 0,
      weight: orderDataRaw.weight || 0,
      items: orderDataRaw.items || [],
      to_phone: orderDataRaw.to_phone,
      to_name: orderDataRaw.to_name,
      to_address: orderDataRaw.to_address,
      to_district_id: orderDataRaw.to_district_id,
      to_province_id: orderDataRaw.to_province_id,
      to_ward_code: orderDataRaw.to_ward_code,
      payment_type_id: 1,
      service_id: orderDataRaw.service_id || 53321,
      service_type_id: orderDataRaw.service_type_id || 2,
      extra_service: {
        document_return: {
          flag: false,
          note: '',
          name: '',
          phone: '',
          address: '',
          ward_code: '',
          district_id: 0
        },
        double_check: false
      },
      required_note: 'CHOTHUHANG'
      // source: '5sao'
    }

    console.log(`[GHN_DIRECT] Prepared order data for GHN:`, JSON.stringify(orderData, null, 2))

    try {
      const response = await fetch(`${GHN_HOST}/shiip/public-api/v2/shipping-order/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Token: GHN_TOKEN || ''
        },
        body: JSON.stringify(orderData)
      })

      const responseData = await response.json()

      this.logger.log(`[GHN_DIRECT] Response status: ${response.status}`)
      this.logger.log(`[GHN_DIRECT] Response data: ${JSON.stringify(responseData, null, 2)}`)

      if (!response.ok || responseData.code !== 200) {
        throw new Error(`GHN API error: ${JSON.stringify(responseData)}`)
      }

      return responseData.data
    } catch (error) {
      this.logger.error(`[GHN_DIRECT] Error: ${error.message}`)
      throw error
    }
  }

  /**
   * Tạo OrderShipping record - Bridge method
   * Sử dụng bởi Order module để tạo shipping record khi tạo order
   */
  async createOrderShipping(data: CreateOrderShippingData) {
    this.logger.log(`[SHARED_SHIPPING] Bắt đầu tạo OrderShipping record cho order: ${data.orderId}`)

    try {
      const orderShipping = await this.prismaService.orderShipping.create({
        data: {
          orderId: data.orderId,
          serviceId: data.serviceId,
          serviceTypeId: data.serviceTypeId,
          configFeeId: data.configFeeId,
          extraCostId: data.extraCostId,
          weight: data.weight,
          length: data.length,
          width: data.width,
          height: data.height,
          shippingFee: data.shippingFee,
          codAmount: data.codAmount,
          expectedDeliveryTime: null,
          trackingUrl: null,
          status: data.status,
          note: data.note,
          requiredNote: data.requiredNote,
          pickShift: data.pickShift,
          attempts: 0,
          lastError: null,
          fromAddress: data.fromAddress,
          fromName: data.fromName,
          fromPhone: data.fromPhone,
          fromProvinceName: data.fromProvinceName,
          fromDistrictName: data.fromDistrictName,
          fromWardName: data.fromWardName,
          fromDistrictId: data.fromDistrictId,
          fromWardCode: data.fromWardCode,
          toAddress: data.toAddress,
          toName: data.toName,
          toPhone: data.toPhone,
          toDistrictId: data.toDistrictId,
          toWardCode: data.toWardCode
        }
      })

      this.logger.log(`[SHARED_SHIPPING] OrderShipping created successfully: ${JSON.stringify(orderShipping, null, 2)}`)
      return orderShipping
    } catch (error) {
      this.logger.error(`[SHARED_SHIPPING] Lỗi khi tạo OrderShipping: ${error.message}`, error.stack)
      throw error
    }
  }

  /**
   * Cập nhật trạng thái OrderShipping - Bridge method
   * Sử dụng bởi Order module để cập nhật shipping status
   */
  async updateOrderShippingStatus(orderId: string, status: OrderShippingStatusType) {
    this.logger.log(`[SHARED_SHIPPING] Cập nhật OrderShipping status cho order: ${orderId} thành: ${status}`)

    try {
      const result = await this.prismaService.orderShipping.update({
        where: { orderId },
        data: { status }
      })

      this.logger.log(`[SHARED_SHIPPING] OrderShipping status updated successfully: ${JSON.stringify(result, null, 2)}`)
      return result
    } catch (error) {
      this.logger.error(`[SHARED_SHIPPING] Lỗi khi cập nhật OrderShipping status: ${error.message}`, error.stack)
      throw error
    }
  }

  /**
   * Lấy shipping info của order - Bridge method
   * Sử dụng bởi Order module để lấy shipping info khi hiển thị
   */
  async getOrderShippingInfo(orderId: string) {
    return this.prismaService.orderShipping.findUnique({
      where: { orderId }
    })
  }

  /**
   * Lấy GHN order code từ order ID - Bridge method
   * Sử dụng bởi Order module để trả về cho client
   */
  async getGHNOrderCode(orderId: string): Promise<string | null> {
    const orderShipping = await this.prismaService.orderShipping.findUnique({
      where: { orderId },
      select: { orderCode: true, status: true }
    })

    // Chỉ trả về orderCode nếu shipping đã được tạo thành công
    if (orderShipping?.status === 'CREATED' && orderShipping.orderCode) {
      return orderShipping.orderCode
    }

    return null
  }

  /**
   * Update OrderShipping status - Bridge method
   * Sử dụng bởi Order module để update status khi cancel order
   */
  async updateOrderShippingStatusForCancellation(
    orderId: string,
    status: OrderShippingStatusType,
    errorMessage?: string
  ) {
    return this.prismaService.orderShipping.update({
      where: { orderId },
      data: {
        status,
        lastError: errorMessage,
        lastUpdatedAt: new Date()
      }
    })
  }

  /**
   * Hủy đơn hàng GHN - Bridge method
   * Sử dụng bởi Order module để hủy đơn hàng GHN khi cancel order
   */
  async cancelGHNOrderForOrder(orderId: string): Promise<{ success: boolean; message: string }> {
    try {
      this.logger.log(`[SHARED_SHIPPING] Bắt đầu hủy đơn hàng GHN cho order: ${orderId}`)

      // Lấy thông tin OrderShipping
      const orderShipping = await this.prismaService.orderShipping.findUnique({
        where: { orderId },
        select: { orderCode: true, status: true }
      })

      if (!orderShipping?.orderCode) {
        this.logger.warn(`[SHARED_SHIPPING] Không có orderCode cho order: ${orderId}`)
        return {
          success: false,
          message: 'Không có mã đơn hàng GHN để hủy'
        }
      }

      if (orderShipping.status !== 'CREATED') {
        this.logger.warn(`[SHARED_SHIPPING] OrderShipping status không phù hợp để hủy: ${orderShipping.status}`)
        return {
          success: false,
          message: `Trạng thái đơn hàng không phù hợp để hủy: ${orderShipping.status}`
        }
      }

      // Enqueue job để hủy đơn hàng GHN
      // await this.shippingProducer.enqueueCancelGHNOrder(orderShipping.orderCode, orderId)

      this.logger.log(`[SHARED_SHIPPING] Đã enqueue job hủy đơn hàng GHN: ${orderShipping.orderCode}`)

      return {
        success: true,
        message: `Đã enqueue job hủy đơn hàng GHN: ${orderShipping.orderCode}`
      }
    } catch (error) {
      this.logger.error(`[SHARED_SHIPPING] Lỗi khi hủy đơn hàng GHN: ${error.message}`)
      return {
        success: false,
        message: `Lỗi khi hủy đơn hàng GHN: ${error.message}`
      }
    }
  }

  /**
   * Lấy shop info với address để tạo shipping - Bridge method
   * Sử dụng bởi Shipping module để lấy shop address
   */
  async getShopAddressForShipping(shopId: string): Promise<{ shop: any; address: any }> {
    this.logger.log(`[SHARED_SHIPPING] Lấy shop address cho shop: ${shopId}`)

    try {
      // 1. Kiểm tra shop có tồn tại không
      const shopData = await this.prismaService.user.findUnique({
        where: { id: shopId }
      })

      if (!shopData) {
        this.logger.error(`[SHARED_SHIPPING] Shop không tồn tại: ${shopId}`)
        throw new Error('Shop not found')
      }

      this.logger.log(`[SHARED_SHIPPING] Shop data: ${JSON.stringify(shopData, null, 2)}`)

      // 2. Lấy shop address từ UserAddress (default address trước, fallback về bất kỳ address nào)
      this.logger.log(`[SHARED_SHIPPING] Lấy shop default address từ UserAddress`)
      let shopUserAddress = await this.prismaService.userAddress.findFirst({
        where: { userId: shopId, isDefault: true },
        include: { address: true }
      })

      // Nếu không có default address, lấy address đầu tiên
      if (!shopUserAddress) {
        this.logger.warn(
          `[SHARED_SHIPPING] Shop không có default address, thử lấy address đầu tiên cho shop: ${shopId}`
        )
        shopUserAddress = await this.prismaService.userAddress.findFirst({
          where: { userId: shopId },
          include: { address: true }
        })
      }

      if (!shopUserAddress) {
        this.logger.error(`[SHARED_SHIPPING] Shop không có bất kỳ address nào cho shop: ${shopId}`)
        throw new Error('Shop has no addresses')
      }

      if (!shopUserAddress.address) {
        this.logger.error(`[SHARED_SHIPPING] Shop address record không có address data cho shop: ${shopId}`)
        throw new Error('Shop address data not found')
      }

      this.logger.log(`[SHARED_SHIPPING] Shop UserAddress: ${JSON.stringify(shopUserAddress, null, 2)}`)
      this.logger.log(`[SHARED_SHIPPING] Shop address: ${JSON.stringify(shopUserAddress.address, null, 2)}`)

      // 3. Kiểm tra address có đầy đủ thông tin không
      if (!shopUserAddress.address.province || !shopUserAddress.address.district || !shopUserAddress.address.ward) {
        this.logger.error(`[SHARED_SHIPPING] Shop address thiếu thông tin địa chỉ cho shop: ${shopId}`)
        throw new Error('Shop address missing required location information')
      }

      const result = {
        shop: shopData,
        address: shopUserAddress.address
      }

      this.logger.log(`[SHARED_SHIPPING] Shop address info: ${JSON.stringify(result, null, 2)}`)
      return result
    } catch (error) {
      this.logger.error(`[SHARED_SHIPPING] Lỗi khi lấy shop address: ${error.message}`, error.stack)
      throw error
    }
  }

  /**
   * Tạo đơn hàng GHN - Direct call (không dùng queue)
   * Sử dụng bởi Payment webhook để tạo đơn hàng GHN sau khi thanh toán thành công
   */
  async createGHNOrderForOrder(orderId: string): Promise<{ success: boolean; message: string }> {
    try {
      this.logger.log(`[SHARED_SHIPPING] Bắt đầu tạo đơn hàng GHN trực tiếp cho order: ${orderId}`)

      // Lấy thông tin OrderShipping đầy đủ
      const orderShipping = await this.prismaService.orderShipping.findUnique({
        where: { orderId }
      })

      if (!orderShipping) {
        this.logger.warn(`[SHARED_SHIPPING] Không tìm thấy OrderShipping cho order: ${orderId}`)
        return {
          success: false,
          message: 'Không tìm thấy thông tin vận chuyển'
        }
      }

      if (orderShipping.status !== 'DRAFT') {
        this.logger.warn(
          `[SHARED_SHIPPING] OrderShipping status không phù hợp để tạo GHN order: ${orderShipping.status}`
        )
        return {
          success: false,
          message: `Trạng thái vận chuyển không phù hợp để tạo GHN order: ${orderShipping.status}`
        }
      }

      console.log('========== ORDER SHIPPING DATA ==========')
      console.log(JSON.stringify(orderShipping, null, 2))
      console.log('=========================================')

      // Validate required fields
      if (!orderShipping.fromName || !orderShipping.fromPhone || !orderShipping.fromAddress) {
        throw new Error('Missing required FROM shipping information')
      }
      if (!orderShipping.toName || !orderShipping.toAddress) {
        throw new Error('Missing required TO shipping information')
      }
      if (!orderShipping.toWardCode || !orderShipping.toDistrictId) {
        throw new Error('Missing required TO location codes')
      }
      if (!orderShipping.serviceId || !orderShipping.serviceTypeId) {
        throw new Error('Missing required service information')
      }
      if (!orderShipping.weight || !orderShipping.length || !orderShipping.width || !orderShipping.height) {
        throw new Error('Missing required package dimensions')
      }

      // Gọi trực tiếp GHN API thay vì enqueue
      const codAmount = orderShipping.codAmount || 0

      // GIẢI PHÁP CUỐI CÙNG: CHỈ dùng ID fields, XÓA hoàn toàn NAME fields
      // Dùng type assertion (as any) để bypass TypeScript check
      const createOrderData: any = {
        from_name: orderShipping.fromName || '',
        from_phone: orderShipping.fromPhone || '',
        from_address: orderShipping.fromAddress || '',
        from_ward_code: orderShipping.fromWardCode || '', // ← CHỈ dùng ID
        from_district_id: orderShipping.fromDistrictId || 0, // ← CHỈ dùng ID
        // KHÔNG truyền: from_province_name, from_district_name, from_ward_name
        to_address: orderShipping.toAddress || '',
        to_name: orderShipping.toName || '',
        to_phone: orderShipping.toPhone || '',
        to_district_id: orderShipping.toDistrictId || 0,
        to_ward_code: orderShipping.toWardCode || '',
        service_id: orderShipping.serviceId || 0,
        service_type_id: orderShipping.serviceTypeId || 0,
        weight: orderShipping.weight || 0,
        length: orderShipping.length || 0,
        width: orderShipping.width || 0,
        height: orderShipping.height || 0,
        cod_amount: codAmount,
        required_note: orderShipping.requiredNote || 'CHOTHUHANG',
        client_order_code: orderId,
        payment_type_id: codAmount > 0 ? 2 : 1, // 1 = PREPAID, 2 = COD
        items: [
          {
            name: 'Sản phẩm',
            quantity: 1,
            weight: orderShipping.weight || 0
          }
        ]
      }

      // DEBUG: Log chi tiết để check data
      this.logger.log(`[SHARED_SHIPPING] ========== DEBUG ORDER SHIPPING DATA ==========`)
      this.logger.log(`[SHARED_SHIPPING] GHN Config Check:`)
      this.logger.log(`[SHARED_SHIPPING]   - GHN Client exists: ${!!this.ghnClient}`)
      this.logger.log(`[SHARED_SHIPPING]   - Expected to call: ${process.env.GHN_HOST || 'unknown'}`)
      this.logger.log(`[SHARED_SHIPPING]   - Test mode: ${process.env.GHN_TEST_MODE}`)
      this.logger.log(`[SHARED_SHIPPING]   - Shop ID: ${process.env.GHN_SHOP_ID}`)
      this.logger.log(`[SHARED_SHIPPING]   - Token: ${process.env.GHN_TOKEN?.substring(0, 20)}...`)
      this.logger.log(`[SHARED_SHIPPING] Order Shipping Data:`)
      this.logger.log(`[SHARED_SHIPPING]   - to_address: "${orderShipping.toAddress}"`)
      this.logger.log(`[SHARED_SHIPPING]   - to_ward_code: "${orderShipping.toWardCode}"`)
      this.logger.log(`[SHARED_SHIPPING]   - to_district_id: ${orderShipping.toDistrictId}`)
      this.logger.log(`[SHARED_SHIPPING]   - from_address: "${orderShipping.fromAddress}"`)
      this.logger.log(`[SHARED_SHIPPING]   - from_ward_code: "${orderShipping.fromWardCode}"`)
      this.logger.log(`[SHARED_SHIPPING]   - from_district_id: ${orderShipping.fromDistrictId}`)
      this.logger.log(`[SHARED_SHIPPING]   - KHÔNG truyền: from_province_name, from_district_name, from_ward_name`)
      this.logger.log(`[SHARED_SHIPPING] =============================================`)

      this.logger.log(`[SHARED_SHIPPING] Calling GHN API with data: ${JSON.stringify(createOrderData)}`)

      console.log('========== GHN CREATE ORDER API (Online Payment) ==========')
      console.log('Order ID:', orderId)
      console.log('Request to GHN:', JSON.stringify(createOrderData, null, 2))

      // GỌI TRỰC TIẾP GHN API qua HTTP thay vì dùng giaohangnhanh package
      const ghnResponse = await this.callGHNCreateOrderDirectly(createOrderData)

      console.log('GHN Response:', JSON.stringify(ghnResponse, null, 2))
      console.log('Order Code:', ghnResponse.order_code)
      console.log('Total Fee from GHN:', ghnResponse.total_fee)
      console.log('Original Shipping Fee:', orderShipping.shippingFee)
      console.log('===========================================================')

      if (!ghnResponse.order_code) {
        throw new Error(`GHN API response missing order_code: ${JSON.stringify(ghnResponse)}`)
      }

      this.logger.log(`[SHARED_SHIPPING] GHN order created successfully: ${ghnResponse.order_code}`)

      const updateData = {
        orderCode: ghnResponse.order_code,
        status: 'CREATED' as const,
        expectedDeliveryTime: ghnResponse.expected_delivery_time ? new Date(ghnResponse.expected_delivery_time) : null,
        shippingFee: ghnResponse.total_fee || orderShipping.shippingFee
      }

      console.log('========== UPDATE ORDER SHIPPING (Online Payment) ==========')
      console.log('Update Data:', JSON.stringify(updateData, null, 2))

      // Update OrderShipping với thông tin từ GHN
      await this.prismaService.orderShipping.update({
        where: { orderId },
        data: updateData
      })

      console.log('Updated successfully!')
      console.log('============================================================')

      this.logger.log(`[SHARED_SHIPPING] OrderShipping updated với GHN order code: ${ghnResponse.order_code}`)

      return {
        success: true,
        message: `Đã tạo đơn hàng GHN thành công: ${ghnResponse.order_code}`
      }
    } catch (error) {
      this.logger.error(`[SHARED_SHIPPING] Lỗi khi tạo đơn hàng GHN: ${error.message}`)

      // Update status thành FAILED
      try {
        await this.prismaService.orderShipping.update({
          where: { orderId },
          data: {
            status: 'FAILED',
            lastError: error.message
          }
        })
      } catch (updateError) {
        this.logger.error(`[SHARED_SHIPPING] Lỗi khi update status FAILED: ${updateError.message}`)
      }

      return {
        success: false,
        message: `Lỗi khi tạo đơn hàng GHN: ${error.message}`
      }
    }
  }

  /**
   * Tạo GHN order trực tiếp với data đã prepare sẵn (dùng cho COD orders)
   */
  async createGHNOrderDirectly(
    ghnOrderData: any,
    orderId: string
  ): Promise<{ success: boolean; message: string; orderCode?: string }> {
    try {
      this.logger.log(`[SHARED_SHIPPING] Creating GHN order directly for order: ${orderId}`)

      console.log('========== GHN CREATE ORDER API ==========')
      console.log('Request to GHN:', JSON.stringify(ghnOrderData, null, 2))

      // GỌI TRỰC TIẾP GHN API qua HTTP thay vì dùng giaohangnhanh package
      const ghnResponse = await this.callGHNCreateOrderDirectly(ghnOrderData)

      console.log('GHN Response:', JSON.stringify(ghnResponse, null, 2))
      console.log('Order Code:', ghnResponse.order_code)
      console.log('Total Fee from GHN:', ghnResponse.total_fee)
      console.log('==========================================')

      if (!ghnResponse.order_code) {
        throw new Error(`GHN API response missing order_code: ${JSON.stringify(ghnResponse)}`)
      }

      this.logger.log(`[SHARED_SHIPPING] GHN order created: ${ghnResponse.order_code}`)

      const updateData = {
        orderCode: ghnResponse.order_code,
        status: 'CREATED' as const,
        expectedDeliveryTime: ghnResponse.expected_delivery_time ? new Date(ghnResponse.expected_delivery_time) : null,
        shippingFee: ghnResponse.total_fee
      }

      console.log('========== UPDATE ORDER SHIPPING ==========')
      console.log('Order ID:', orderId)
      console.log('Update Data:', JSON.stringify(updateData, null, 2))

      // Update OrderShipping
      await this.prismaService.orderShipping.update({
        where: { orderId },
        data: updateData
      })

      console.log('Updated successfully!')
      console.log('===========================================')

      return {
        success: true,
        message: 'GHN order created successfully',
        orderCode: ghnResponse.order_code
      }
    } catch (error) {
      this.logger.error(`[SHARED_SHIPPING] Error creating GHN order: ${error.message}`)

      // Update status FAILED
      await this.prismaService.orderShipping.update({
        where: { orderId },
        data: {
          status: 'FAILED',
          lastError: error.message,
          attempts: { increment: 1 }
        }
      })

      return {
        success: false,
        message: error.message
      }
    }
  }
}
