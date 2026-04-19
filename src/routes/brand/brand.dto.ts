import { createZodDto } from 'nestjs-zod'
import {
  CreateBrandBodySchema,
  GetBrandDetailResSchema,
  GetBrandParamsSchema,
  GetBrandsResSchema,
  UpdateBrandBodySchema
} from 'src/routes/brand/brand.model'
import { BaseResponseSchema } from 'src/shared/models/response.model'

export class GetBrandsResDTO extends createZodDto(BaseResponseSchema(GetBrandsResSchema)) {}

export class GetBrandParamsDTO extends createZodDto(GetBrandParamsSchema) {}

export class GetBrandDetailResDTO extends createZodDto(BaseResponseSchema(GetBrandDetailResSchema)) {}

export class CreateBrandBodyDTO extends createZodDto(CreateBrandBodySchema) {}

export class UpdateBrandBodyDTO extends createZodDto(UpdateBrandBodySchema) {}
