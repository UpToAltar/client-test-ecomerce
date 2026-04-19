import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

export const GetRecommendationsQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(20)
})

export const GetProductRecommendationsQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(20)
})

export const RecommendedProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  basePrice: z.number(),
  virtualPrice: z.number(),
  images: z.array(z.string()),
  categoryId: z.string().nullable(),
  brandId: z.string(),
  score: z.number(),
  recommendationType: z.enum(['most_viewed', 'same_category', 'related_category', 'popular', 'frequently_bought_together']).optional(),
  brand: z.object({
    id: z.string(),
    name: z.string(),
    logo: z.string()
  }),
  category: z
    .object({
      id: z.string(),
      name: z.string()
    })
    .nullable()
})

export const GetRecommendationsResSchema = z.object({
  data: z.array(RecommendedProductSchema),
  total: z.number(),
  message: z.string()
})

export class GetRecommendationsQueryDTO extends createZodDto(GetRecommendationsQuerySchema) {}
export class GetProductRecommendationsQueryDTO extends createZodDto(GetProductRecommendationsQuerySchema) {}
export class GetRecommendationsResDTO extends createZodDto(GetRecommendationsResSchema) {}

export type GetRecommendationsQueryType = z.infer<typeof GetRecommendationsQuerySchema>
export type GetProductRecommendationsQueryType = z.infer<typeof GetProductRecommendationsQuerySchema>
export type RecommendedProductType = z.infer<typeof RecommendedProductSchema>
export type GetRecommendationsResType = z.infer<typeof GetRecommendationsResSchema>
