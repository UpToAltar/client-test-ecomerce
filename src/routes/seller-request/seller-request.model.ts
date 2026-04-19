import { z } from 'zod'
import { PaginationQuerySchema } from 'src/shared/models/request.model'

export const SellerRequestStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED'])

export const SellerRequestSchema = z.object({
  id: z.string(),
  userId: z.string(),
  shopName: z.string(),
  shopDescription: z.string().nullable(),
  businessLicense: z.string().nullable(),
  taxCode: z.string().nullable(),
  status: SellerRequestStatusSchema,
  rejectionReason: z.string().nullable(),
  approvedById: z.string().nullable(),
  approvedAt: z.string().nullable(),
  rejectedById: z.string().nullable(),
  rejectedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  user: z
    .object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
      phoneNumber: z.string()
    })
    .optional()
})

// User tạo request
export const CreateSellerRequestBodySchema = z.object({
  shopName: z.string().min(3).max(500),
  shopDescription: z.string().max(2000).optional(),
  businessLicense: z.string().max(1000).optional(),
  taxCode: z.string().max(100).optional()
})

export const CreateSellerRequestResSchema = z.object({
  message: z.string(),
  data: SellerRequestSchema
})

// User xem request của mình
export const GetMySellerRequestResSchema = SellerRequestSchema

// Admin lấy danh sách requests
export const GetSellerRequestsQuerySchema = PaginationQuerySchema.extend({
  status: SellerRequestStatusSchema.optional()
})

export const GetSellerRequestsResSchema = z.object({
  message: z.string(),
  data: z.array(SellerRequestSchema),
  metadata: z.object({
    totalItems: z.number(),
    page: z.number(),
    limit: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrev: z.boolean()
  })
})

// Admin duyệt/từ chối request
export const ApproveSellerRequestParamsSchema = z.object({
  requestId: z.string()
})

export const RejectSellerRequestBodySchema = z.object({
  rejectionReason: z.string().min(10).max(2000)
})

export const ApproveSellerRequestResSchema = z.object({
  message: z.string(),
  data: SellerRequestSchema
})

export type SellerRequestStatusType = z.infer<typeof SellerRequestStatusSchema>
export type CreateSellerRequestBodyType = z.infer<typeof CreateSellerRequestBodySchema>
export type GetSellerRequestsQueryType = z.infer<typeof GetSellerRequestsQuerySchema>
export type RejectSellerRequestBodyType = z.infer<typeof RejectSellerRequestBodySchema>
