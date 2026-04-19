import { createZodDto } from 'nestjs-zod'
import {
  CreateCategoryBodySchema,
  GetCategoryDetailResSchema,
  GetCategoryParamsSchema,
  GetAllCategoriesResSchema,
  UpdateCategoryBodySchema,
  GetAllCategoriesQuerySchema
} from 'src/routes/category/category.model'
import { BaseResponseSchema } from 'src/shared/models/response.model'

export class GetAllCategoriesResDTO extends createZodDto(BaseResponseSchema(GetAllCategoriesResSchema)) {}

export class GetAllCategoriesQueryDTO extends createZodDto(GetAllCategoriesQuerySchema) {}

export class GetCategoryParamsDTO extends createZodDto(GetCategoryParamsSchema) {}

export class GetCategoryDetailResDTO extends createZodDto(BaseResponseSchema(GetCategoryDetailResSchema)) {}

export class CreateCategoryBodyDTO extends createZodDto(CreateCategoryBodySchema) {}

export class UpdateCategoryBodyDTO extends createZodDto(UpdateCategoryBodySchema) {}
