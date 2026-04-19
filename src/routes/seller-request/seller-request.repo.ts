import { Injectable } from '@nestjs/common'
import { PrismaService } from 'src/shared/services/prisma.service'
import { CreateSellerRequestBodyType, GetSellerRequestsQueryType } from './seller-request.model'

@Injectable()
export class SellerRequestRepo {
  constructor(private readonly prismaService: PrismaService) {}

  async create(userId: string, data: CreateSellerRequestBodyType) {
    return this.prismaService.sellerRequest.create({
      data: {
        userId,
        shopName: data.shopName,
        shopDescription: data.shopDescription,
        businessLicense: data.businessLicense,
        taxCode: data.taxCode
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        }
      }
    })
  }

  async findByUserId(userId: string) {
    return this.prismaService.sellerRequest.findFirst({
      where: {
        userId,
        status: 'PENDING'
      }
    })
  }

  async findMyRequest(userId: string) {
    return this.prismaService.sellerRequest.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    })
  }

  async list(query: GetSellerRequestsQueryType) {
    const { page = 1, limit = 10, status } = query

    const where: any = {}
    if (status) {
      where.status = status
    }

    const [data, total] = await Promise.all([
      this.prismaService.sellerRequest.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phoneNumber: true
            }
          }
        }
      }),
      this.prismaService.sellerRequest.count({ where })
    ])

    return {
      data,
      metadata: {
        totalItems: total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    }
  }

  async findById(requestId: string) {
    return this.prismaService.sellerRequest.findUnique({
      where: { id: requestId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        }
      }
    })
  }

  async approve(requestId: string, adminId: string) {
    return this.prismaService.sellerRequest.update({
      where: { id: requestId },
      data: {
        status: 'APPROVED',
        approvedById: adminId,
        approvedAt: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        }
      }
    })
  }

  async reject(requestId: string, adminId: string, rejectionReason: string) {
    return this.prismaService.sellerRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        rejectedById: adminId,
        rejectedAt: new Date(),
        rejectionReason
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true
          }
        }
      }
    })
  }
}
