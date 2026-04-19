import { Controller, Get, Param, Query, Logger, Put, Body } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  GetManageOrderListQueryDTO,
  GetManageOrderListResDTO,
  GetManageOrderDetailResDTO,
  GetOrderParamsDTO,
  UpdateOrderStatusBodyDTO,
  UpdateOrderStatusParamsDTO,
  UpdateOrderStatusResDTO
} from 'src/routes/order/order.dto'
import { ActiveUser } from 'src/shared/decorators/active-user.decorator'
import { AccessTokenPayload } from 'src/shared/types/jwt.type'
import { ManageOrderService } from './manage-order.service'

@Controller('manage-order/orders')
export class ManageOrderController {
  private readonly logger = new Logger(ManageOrderController.name)

  constructor(private readonly manageOrderService: ManageOrderService) {}

  @Get()
  // @ZodSerializerDto(GetManageOrderListResDTO)
  async list(@Query() query: GetManageOrderListQueryDTO, @ActiveUser() user: AccessTokenPayload) {
    this.logger.log(`[MANAGE_ORDER_CONTROLLER] GET /manage-order/orders - User: ${user.userId}`)
    return this.manageOrderService.list({
      query,
      roleNameRequest: user.roleName,
      userIdRequest: user.userId
    })
  }

  @Get(':orderId')
  // @ZodSerializerDto(GetManageOrderDetailResDTO)
  async detail(@Param() params: GetOrderParamsDTO, @ActiveUser() user: AccessTokenPayload) {
    this.logger.log(`[MANAGE_ORDER_CONTROLLER] GET /manage-order/orders/${params.orderId} - User: ${user.userId}`)
    return this.manageOrderService.detail({
      orderId: params.orderId,
      roleNameRequest: user.roleName,
      userIdRequest: user.userId
    })
  }

  @Put(':orderId/status')
  // @ZodSerializerDto(UpdateOrderStatusResDTO)
  async updateStatus(
    @Param() params: UpdateOrderStatusParamsDTO,
    @Body() body: UpdateOrderStatusBodyDTO,
    @ActiveUser() user: AccessTokenPayload
  ) {
    this.logger.log(
      `[MANAGE_ORDER_CONTROLLER] PUT /manage-order/orders/${params.orderId}/status - User: ${user.userId}, New Status: ${body.status}`
    )
    return this.manageOrderService.updateStatus({
      orderId: params.orderId,
      newStatus: body.status,
      roleNameRequest: user.roleName,
      userIdRequest: user.userId
    })
  }
}
