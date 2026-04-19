import { createZodDto } from 'nestjs-zod'
import {
  CreateSellerRequestBodySchema,
  CreateSellerRequestResSchema,
  GetMySellerRequestResSchema,
  GetSellerRequestsQuerySchema,
  GetSellerRequestsResSchema,
  ApproveSellerRequestParamsSchema,
  RejectSellerRequestBodySchema,
  ApproveSellerRequestResSchema
} from './seller-request.model'
import { BaseResponseSchema } from 'src/shared/models/response.model'

export class CreateSellerRequestBodyDTO extends createZodDto(CreateSellerRequestBodySchema) {}
export class CreateSellerRequestResDTO extends createZodDto(CreateSellerRequestResSchema) {}
export class GetMySellerRequestResDTO extends createZodDto(BaseResponseSchema(GetMySellerRequestResSchema)) {}
export class GetSellerRequestsQueryDTO extends createZodDto(GetSellerRequestsQuerySchema) {}
export class GetSellerRequestsResDTO extends createZodDto(GetSellerRequestsResSchema) {}
export class ApproveSellerRequestParamsDTO extends createZodDto(ApproveSellerRequestParamsSchema) {}
export class RejectSellerRequestBodyDTO extends createZodDto(RejectSellerRequestBodySchema) {}
export class ApproveSellerRequestResDTO extends createZodDto(ApproveSellerRequestResSchema) {}
