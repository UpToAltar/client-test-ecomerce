import { createZodDto } from 'nestjs-zod'
import {
  CancelOrderResSchema,
  CreateOrderBodySchema,
  CreateOrderResSchema,
  GetOrderDetailResSchema,
  GetOrderListQuerySchema,
  GetOrderListResSchema,
  GetOrderParamsSchema,
  CalculateOrderPerShopSchema,
  CalculateOrderResSchema,
  GetManageOrderListQuerySchema,
  GetManageOrderListResSchema,
  GetManageOrderDetailResSchema,
  GetRevenueStatisticsQuerySchema,
  GetRevenueStatisticsResSchema,
  UpdateOrderStatusBodySchema,
  UpdateOrderStatusParamsSchema,
  UpdateOrderStatusResSchema
} from 'src/routes/order/order.model'
import { BaseResponseSchema } from 'src/shared/models/response.model'

export class GetOrderListResDTO extends createZodDto(BaseResponseSchema(GetOrderListResSchema)) {}

export class GetOrderListQueryDTO extends createZodDto(GetOrderListQuerySchema) {}

export class GetOrderDetailResDTO extends createZodDto(BaseResponseSchema(GetOrderDetailResSchema)) {}

export class CreateOrderBodyDTO extends createZodDto(CreateOrderBodySchema) {}

export class CreateOrderResDTO extends createZodDto(CreateOrderResSchema) {}

export class CancelOrderResDTO extends createZodDto(BaseResponseSchema(CancelOrderResSchema)) {}

export class GetOrderParamsDTO extends createZodDto(GetOrderParamsSchema) {}

export class CalculateOrderBodyDTO extends createZodDto(CalculateOrderPerShopSchema) {}

export class CalculateOrderResDTO extends createZodDto(CalculateOrderResSchema) {}

// Manage Order DTOs
export class GetManageOrderListQueryDTO extends createZodDto(GetManageOrderListQuerySchema) {}

export class GetManageOrderListResDTO extends createZodDto(GetManageOrderListResSchema) {}

export class GetManageOrderDetailResDTO extends createZodDto(GetManageOrderDetailResSchema) {}

// Revenue Statistics DTOs
export class GetRevenueStatisticsQueryDTO extends createZodDto(GetRevenueStatisticsQuerySchema) {}

export class GetRevenueStatisticsResDTO extends createZodDto(GetRevenueStatisticsResSchema) {}

// Update Order Status DTOs
export class UpdateOrderStatusBodyDTO extends createZodDto(UpdateOrderStatusBodySchema) {}

export class UpdateOrderStatusParamsDTO extends createZodDto(UpdateOrderStatusParamsSchema) {}

export class UpdateOrderStatusResDTO extends createZodDto(UpdateOrderStatusResSchema) {}
