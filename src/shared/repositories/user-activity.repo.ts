import { Injectable } from '@nestjs/common'
import { PrismaService } from '../services/prisma.service'
import { ActivityType } from '@prisma/client'

export interface CreateUserActivityLogDto {
  userId: string
  activityType: ActivityType
  productId?: string
  skuId?: string
  orderId?: string
}

@Injectable()
export class UserActivityRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateUserActivityLogDto) {
    return this.prisma.userActivityLog.create({
      data: {
        userId: data.userId,
        activityType: data.activityType,
        productId: data.productId,
        skuId: data.skuId,
        orderId: data.orderId
      }
    })
  }

  async findByUserId(userId: string, limit = 100) {
    return this.prisma.userActivityLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        product: true,
        sku: true,
        order: true
      }
    })
  }

  async findByUserAndType(userId: string, activityType: ActivityType, limit = 100) {
    return this.prisma.userActivityLog.findMany({
      where: {
        userId,
        activityType
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        product: true,
        sku: true,
        order: true
      }
    })
  }
}
