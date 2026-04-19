import { Injectable } from '@nestjs/common'
import { PrismaService } from 'src/shared/services/prisma.service'
import { GetUserActivityLogsQueryType, GetUserActivityLogsResType } from './audit.model'

@Injectable()
export class AuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: GetUserActivityLogsQueryType): Promise<GetUserActivityLogsResType> {
    const { page = 1, limit = 20, userId, activityType, productId, orderId, startDate, endDate } = query

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = {}

    if (userId) {
      where.userId = userId
    }

    if (activityType) {
      where.activityType = activityType
    }

    if (productId) {
      where.productId = productId
    }

    if (orderId) {
      where.orderId = orderId
    }

    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) {
        where.createdAt.gte = startDate
      }
      if (endDate) {
        where.createdAt.lte = endDate
      }
    }

    // Execute queries in parallel
    const [data, totalItems] = await Promise.all([
      this.prisma.userActivityLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc'
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true
            }
          },
          product: {
            select: {
              id: true,
              name: true,
              images: true
            }
          },
          sku: {
            select: {
              id: true,
              value: true,
              image: true
            }
          },
          order: {
            select: {
              id: true,
              status: true
            }
          }
        }
      }),
      this.prisma.userActivityLog.count({ where })
    ])

    return {
      data,
      totalItems,
      page,
      limit,
      totalPages: Math.ceil(totalItems / limit)
    }
  }

  async getStats() {
    // Get total activities count
    const totalActivities = await this.prisma.userActivityLog.count()

    // Get activities by type
    const activitiesByTypeRaw = await this.prisma.userActivityLog.groupBy({
      by: ['activityType'],
      _count: {
        activityType: true
      }
    })

    const activitiesByType: Record<string, number> = {}
    activitiesByTypeRaw.forEach((item) => {
      activitiesByType[item.activityType] = item._count.activityType
    })

    // Get recent activities (last 10)
    const recentActivities = await this.prisma.userActivityLog.findMany({
      take: 10,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true
          }
        },
        product: {
          select: {
            id: true,
            name: true,
            images: true
          }
        },
        sku: {
          select: {
            id: true,
            value: true,
            image: true
          }
        },
        order: {
          select: {
            id: true,
            status: true
          }
        }
      }
    })

    return {
      totalActivities,
      activitiesByType,
      recentActivities
    }
  }

  async getUserActivitySummary(userId: string) {
    const activitiesByType = await this.prisma.userActivityLog.groupBy({
      by: ['activityType'],
      where: {
        userId
      },
      _count: {
        activityType: true
      }
    })

    const summary: Record<string, number> = {}
    activitiesByType.forEach((item) => {
      summary[item.activityType] = item._count.activityType
    })

    return summary
  }

  async getActivityTrends(days: number = 7) {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const activities = await this.prisma.userActivityLog.groupBy({
      by: ['activityType', 'createdAt'],
      where: {
        createdAt: {
          gte: startDate
        }
      },
      _count: {
        activityType: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    return activities
  }
}
