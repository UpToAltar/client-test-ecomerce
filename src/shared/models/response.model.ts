import { z } from 'zod'

export function BaseResponseSchema<T extends z.ZodType>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    statusCode: z.number()
  })
}

export const MessageResSchema = z.object({
  message: z.string()
})

export type MessageResType = z.infer<typeof MessageResSchema>
