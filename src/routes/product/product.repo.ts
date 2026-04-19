import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import {
  CreateProductBodyType,
  GetProductDetailResType,
  GetProductsResType,
  UpdateProductBodyType
} from 'src/routes/product/product.model'
import { OrderByType, SortBy, SortByType } from 'src/shared/constants/other.constant'
import { ProductType } from 'src/shared/models/shared-product.model'
import { PrismaService } from 'src/shared/services/prisma.service'

@Injectable()
export class ProductRepo {
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Helper function to get all descendant category IDs recursively
   * This will traverse down to the deepest level of the category tree
   * @param categoryIds - Array of parent category IDs
   * @returns Array of all category IDs including parents and all descendants at every level
   */
  private async getAllDescendantCategoryIds(categoryIds: string[]): Promise<string[]> {
    const allCategoryIds = new Set<string>(categoryIds)

    // Function to recursively get children at all levels
    const getChildren = async (parentIds: string[]): Promise<void> => {
      if (parentIds.length === 0) return

      // Find all direct children of current level parents
      const children = await this.prismaService.category.findMany({
        where: {
          parentCategoryId: {
            in: parentIds
          },
          deletedAt: null
        },
        select: {
          id: true
        }
      })

      const childIds = children.map((c) => c.id)

      // Filter out IDs we've already processed to avoid infinite loops
      const newIds = childIds.filter((id) => !allCategoryIds.has(id))
      newIds.forEach((id) => allCategoryIds.add(id))

      // Continue recursion with children until we reach leaf categories
      // This ensures we query down to the deepest level
      if (newIds.length > 0) {
        await getChildren(newIds)
      }
    }

    await getChildren(categoryIds)

    return Array.from(allCategoryIds)
  }

  async list({
    limit,
    page,
    name,
    brandIds,
    categories,
    minPrice,
    maxPrice,
    createdById,
    isPublic,
    orderBy,
    sortBy
  }: {
    limit: number
    page: number
    name?: string
    brandIds?: string[]
    categories?: string[]
    minPrice?: number
    maxPrice?: number
    createdById?: string
    isPublic?: boolean
    languageId?: string
    orderBy: OrderByType
    sortBy: SortByType
  }): Promise<GetProductsResType> {
    const skip = (page - 1) * limit
    const take = limit
    let where: Prisma.ProductWhereInput = {
      deletedAt: null,
      createdById: createdById ? createdById : undefined
    }

    if (isPublic === true) {
      where.publishedAt = {
        lte: new Date(),
        not: null
      }
    } else if (isPublic === false) {
      where = {
        ...where,
        OR: [{ publishedAt: null }, { publishedAt: { gt: new Date() } }]
      }
    }

    // Lọc theo tên sản phẩm trực tiếp từ bảng Product
    if (name) {
      // Use raw SQL for case-insensitive search to fix Prisma contains issue
      where.name = {
        contains: name,
        mode: Prisma.QueryMode.insensitive
      }
    }

    if (brandIds && brandIds.length > 0) {
      where.brandId = {
        in: brandIds
      }
    }

    if (categories && categories.length > 0) {
      // Get all descendant category IDs including the original ones
      const allCategoryIds = await this.getAllDescendantCategoryIds(categories)
      where.categoryId = {
        in: allCategoryIds
      }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.basePrice = {
        gte: minPrice,
        lte: maxPrice
      }
    }

    let caculatedOrderBy: Prisma.ProductOrderByWithRelationInput | Prisma.ProductOrderByWithRelationInput[] = {
      createdAt: orderBy
    }

    if (sortBy === SortBy.Price) {
      caculatedOrderBy = {
        basePrice: orderBy
      }
    } else if (sortBy === SortBy.Sale) {
      caculatedOrderBy = {
        orders: {
          _count: orderBy
        }
      }
    }

    const [totalItems, data] = await Promise.all([
      this.prismaService.product.count({
        where
      }),
      this.prismaService.product.findMany({
        where,
        include: {
          brand: true,
          category: true,
          skus: {
            where: { deletedAt: null }
          },
          orders: {
            where: {
              deletedAt: null,
              status: 'DELIVERED'
            }
          },
          createdBy: {
            select: {
              id: true,
              name: true,
              avatar: true,
              sellerRequests: {
                where: {
                  status: 'APPROVED'
                },
                select: {
                  shopName: true
                },
                take: 1
              }
            }
          }
        },
        orderBy: caculatedOrderBy,
        skip,
        take
      })
    ])

    const totalPages = Math.ceil(totalItems / limit)

    return {
      data,
      metadata: {
        totalItems,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  }

  findById(productId: string): Promise<any | null> {
    return this.prismaService.product.findUnique({
      where: {
        id: productId,
        deletedAt: null
      }
    })
  }


  async countByCreatedBy(createdById: string): Promise<number> {
    return this.prismaService.product.count({
      where: {
        createdById,
        deletedAt: null,
        publishedAt: {
          lte: new Date(),
          not: null
        }
      }
    })
  }

  async countByCreatedByBatch(createdByIds: string[]): Promise<Map<string, number>> {
    if (createdByIds.length === 0) {
      return new Map()
    }

    const products = await this.prismaService.product.groupBy({
      by: ['createdById'],
      where: {
        createdById: {
          in: createdByIds
        },
        deletedAt: null,
        publishedAt: {
          lte: new Date(),
          not: null
        }
      },
      _count: {
        id: true
      }
    })

    const countMap = new Map<string, number>()
    products.forEach((p) => {
      countMap.set(p.createdById, p._count.id)
    })

    return countMap
  }

  getDetail({
    productId,
    isPublic
  }: {
    productId: string
    isPublic?: boolean
  }): Promise<GetProductDetailResType | null> {
    let where: Prisma.ProductWhereUniqueInput = {
      id: productId,
      deletedAt: null
    }
    if (isPublic === true) {
      where.publishedAt = {
        lte: new Date(),
        not: null
      }
    } else if (isPublic === false) {
      where = {
        ...where,
        OR: [{ publishedAt: null }, { publishedAt: { gt: new Date() } }]
      }
    }
    return this.prismaService.product.findUnique({
      where,
      include: {
        skus: {
          where: {
            deletedAt: null
          }
        },
        brand: true,
        category: {
          where: {
            deletedAt: null
          }
        },
        orders: {
          where: {
            deletedAt: null,
            status: 'DELIVERED'
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            avatar: true,
            sellerRequests: {
              where: {
                status: 'APPROVED'
              },
              select: {
                shopName: true
              },
              take: 1
            }
          }
        }
      }
    })
  }

  async create({
    createdById,
    data
  }: {
    createdById: string
    data: CreateProductBodyType
  }): Promise<GetProductDetailResType> {
    const { skus, categoryId, ...productData } = data

    // Create the product first
    const newProduct = await this.prismaService.product.create({
      data: {
        createdById,
        ...productData,
        description: productData.description || undefined,
        categoryId: categoryId || undefined
      }
    })

    // Then create SKUs separately
    if (skus && skus.length > 0) {
      await this.prismaService.sKU.createMany({
        data: skus.map((sku) => ({
          ...sku,
          productId: newProduct.id,
          createdById
        }))
      })
    }

    // Finally, return the product with all needed relations
    return this.prismaService.product.findUnique({
      where: {
        id: newProduct.id
      },
      include: {
        skus: {
          where: { deletedAt: null }
        },
        brand: true,
        category: true
      }
    })
  }

  async update({
    id,
    updatedById,
    data
  }: {
    id: string
    updatedById: string
    data: UpdateProductBodyType
  }): Promise<ProductType> {
    const { skus: dataSkus, categoryId, ...productData } = data
    // SKU đã tồn tại trong DB nhưng không có trong data payload thì sẽ bị xóa
    // SKU đã tồn tại trong DB nhưng có trong data payload thì sẽ được cập nhật
    // SKY không tồn tại trong DB nhưng có trong data payload thì sẽ được thêm mới

    // 1. Lấy danh sách SKU hiện tại trong DB
    const existingSKUs = await this.prismaService.sKU.findMany({
      where: {
        productId: id,
        deletedAt: null
      }
    })

    // 2. Tìm các SKUs cần xóa (tồn tại trong DB nhưng không có trong data payload)
    const skusToDelete = existingSKUs.filter((sku) => dataSkus.every((dataSku) => dataSku.value !== sku.value))
    const skuIdsToDelete = skusToDelete.map((sku) => sku.id)

    // 3. Mapping ID vào trong data payload
    const skusWithId = dataSkus.map((dataSku) => {
      const existingSku = existingSKUs.find((existingSKU) => existingSKU.value === dataSku.value)
      return {
        ...dataSku,
        id: existingSku ? existingSku.id : null
      }
    })

    // 4. Tìm các skus để cập nhật
    const skusToUpdate = skusWithId.filter((sku) => sku.id !== null)

    // 5. Tìm các skus để thêm mới
    const skusToCreate = skusWithId
      .filter((sku) => sku.id === null)
      .map((sku) => {
        const { id: skuId, ...data } = sku
        return {
          ...data,
          productId: id,
          createdById: updatedById
        }
      })
    const [product] = await this.prismaService.$transaction([
      // Cập nhật Product
      this.prismaService.product.update({
        where: {
          id,
          deletedAt: null
        },
        data: {
          ...productData,
          description: productData.description || undefined,
          updatedById,
          categoryId: categoryId || undefined
        }
      }),
      // Xóa mềm các SKU không có trong data payload
      this.prismaService.sKU.updateMany({
        where: {
          id: {
            in: skuIdsToDelete
          }
        },
        data: {
          deletedAt: new Date(),
          deletedById: updatedById
        }
      }),
      // Cập nhật các SKU có trong data payload
      ...skusToUpdate.map((sku) =>
        this.prismaService.sKU.update({
          where: {
            id: sku.id as string
          },
          data: {
            value: sku.value,
            price: sku.price,
            stock: sku.stock,
            image: sku.image,
            updatedById
          }
        })
      ),
      // Thêm mới các SKU không có trong DB
      this.prismaService.sKU.createMany({
        data: skusToCreate
      })
    ])

    return product
  }

  async delete(
    {
      id,
      deletedById
    }: {
      id: string
      deletedById: string
    },
    isHard?: boolean
  ): Promise<ProductType> {
    if (isHard) {
      return this.prismaService.product.delete({
        where: {
          id
        }
      })
    }
    const now = new Date()
    const [product] = await Promise.all([
      this.prismaService.product.update({
        where: {
          id,
          deletedAt: null
        },
        data: {
          deletedAt: now,
          deletedById
        }
      }),
      // Skip productTranslation update as it doesn't exist in the schema
      this.prismaService.sKU.updateMany({
        where: {
          productId: id,
          deletedAt: null
        },
        data: {
          deletedAt: now,
          deletedById
        }
      })
    ])
    return product
  }
}
