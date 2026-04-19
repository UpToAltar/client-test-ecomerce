import { z } from 'zod'

// ================== SCHEMA TẠO THANH TOÁN RECURLY ==================
export const CreateRecurlyPaymentBodySchema = z.object({
  orderId: z.string(),
  tokenId: z.string().optional(), // Token từ Recurly.js frontend
  amount: z.number().optional(), // Optional - will be calculated from order if not provided
  currency: z.string().default('VND'),
  description: z.string().optional()
})

export const CreateRecurlyPaymentResSchema = z.object({
  message: z.string(),
  data: z.object({
    success: z.boolean(),
    transactionId: z.string().nullable(),
    accountId: z.string().nullable(),
    status: z.string()
  })
})

// ================== SCHEMA LẤY THÔNG TIN THẺ ĐÃ LUU ==================
export const GetSavedCardsResSchema = z.array(
  z.object({
    id: z.string(),
    cardType: z.string().nullable(),
    lastFour: z.string().nullable(),
    expMonth: z.number().nullable(),
    expYear: z.number().nullable(),
    updatedAt: z.string().nullable()
  })
)

// ================== TYPES EXPORT ==================
export type CreateRecurlyPaymentBodyType = z.infer<typeof CreateRecurlyPaymentBodySchema>
export type CreateRecurlyPaymentResType = z.infer<typeof CreateRecurlyPaymentResSchema>
export type GetSavedCardsResType = z.infer<typeof GetSavedCardsResSchema>
