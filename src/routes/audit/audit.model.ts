import { ActivityType } from '@prisma/client'
import { PaginationQuerySchema } from 'src/shared/models/request.model'
import { z } from 'zod'

export const ActivityTypeSchema = z.nativeEnum(ActivityType)

export const UserActivityLogSchema = z.object({
  id: z.string(),
  userId: z.string(),
  activityType: ActivityTypeSchema,
  productId: z.string().nullable(),
  skuId: z.string().nullable(),
  orderId: z.string().nullable(),
  createdAt: z.date()
})

export const GetUserActivityLogsQuerySchema = PaginationQuerySchema.extend({
  userId: z.string().optional(),
  activityType: ActivityTypeSchema.optional(),
  productId: z.string().optional(),
  orderId: z.string().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional()
})

export const UserActivityLogDetailSchema = UserActivityLogSchema.extend({
  user: z
    .object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
      avatar: z.string().nullable()
    })
    .nullable(),
  product: z
    .object({
      id: z.string(),
      name: z.string(),
      images: z.array(z.string())
    })
    .nullable(),
  sku: z
    .object({
      id: z.string(),
      value: z.string(),
      image: z.string()
    })
    .nullable(),
  order: z
    .object({
      id: z.string(),
      status: z.string()
    })
    .nullable()
})

export const GetUserActivityLogsResSchema = z.object({
  data: z.array(UserActivityLogDetailSchema),
  totalItems: z.number(),
  page: z.number(),
  limit: z.number(),
  totalPages: z.number()
})

export const GetUserActivityStatsResSchema = z.object({
  totalActivities: z.number(),
  activitiesByType: z.record(z.string(), z.number()),
  recentActivities: z.array(UserActivityLogDetailSchema).max(10)
})

export type UserActivityLogType = z.infer<typeof UserActivityLogSchema>
export type GetUserActivityLogsQueryType = z.infer<typeof GetUserActivityLogsQuerySchema>
export type UserActivityLogDetailType = z.infer<typeof UserActivityLogDetailSchema>
export type GetUserActivityLogsResType = z.infer<typeof GetUserActivityLogsResSchema>
export type GetUserActivityStatsResType = z.infer<typeof GetUserActivityStatsResSchema>
