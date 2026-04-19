import { z } from 'zod'

export const VariantSchema = z.object({
  name: z.string().trim(),
  options: z.array(z.string().trim())
})

export const VariantsSchema = z.array(VariantSchema).superRefine((variants, ctx) => {
  // Kiểm tra variants và variant option có bị trùng hay không
  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i]
    const isExistingVariant = variants.findIndex((v) => v.name.toLowerCase() === variant.name.toLowerCase()) !== i
    if (isExistingVariant) {
      return ctx.addIssue({
        code: 'custom',
        message: `Giá trị ${variant.name} đã tồn tại trong danh sách variants. Vui lòng kiểm tra lại.`,
        path: ['variants']
      })
    }
    const isDifferentOption = variant.options.some((option, index) => {
      const isExistingOption = variant.options.findIndex((o) => o.toLowerCase() === option.toLowerCase()) !== index
      return isExistingOption
    })
    if (isDifferentOption) {
      return ctx.addIssue({
        code: 'custom',
        message: `Variant ${variant.name} chứa các option trùng tên với nhau. Vui lòng kiểm tra lại.`,
        path: ['variants']
      })
    }
  }
})

export const ProductSchema = z.object({
  id: z.string(),
  description: z.string().max(2000).nullable(),
  specifications: z.any().nullable(),
  publishedAt: z.coerce.date().nullable(),
  name: z.string().trim().max(500),
  basePrice: z.number().min(0),
  virtualPrice: z.number().min(0),
  brandId: z.string(),
  images: z.array(z.string()),
  variants: VariantsSchema, // Json field represented as a record
  categoryId: z.string().nullable(),

  createdById: z.string(),
  updatedById: z.string().nullable(),
  deletedById: z.string().nullable(),
  deletedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})

export type ProductType = z.infer<typeof ProductSchema>
export type VariantsType = z.infer<typeof VariantsSchema>
