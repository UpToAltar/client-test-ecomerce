import { Injectable } from '@nestjs/common'
import { CreateUserBodyType, GetUsersQueryType, GetUsersResType, UpdateUserBodyType } from 'src/routes/user/user.model'
import { PrismaService } from 'src/shared/services/prisma.service'
import { UserType } from 'src/shared/models/shared-user.model'

@Injectable()
export class UserRepo {
  constructor(private prismaService: PrismaService) {}

  async list(pagination: GetUsersQueryType): Promise<GetUsersResType> {
    const skip = (pagination.page - 1) * pagination.limit
    const take = pagination.limit

    // Build where clause with search functionality
    const whereClause = {
      deletedAt: null,
      ...(pagination.search && {
        OR: [
          {
            email: {
              contains: pagination.search,
              mode: 'insensitive' as const
            }
          },
          {
            name: {
              contains: pagination.search,
              mode: 'insensitive' as const
            }
          }
        ]
      })
    }

    const [totalItems, data] = await Promise.all([
      this.prismaService.user.count({
        where: whereClause
      }),
      this.prismaService.user.findMany({
        where: whereClause,
        skip,
        take,
        include: {
          role: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      })
    ])
    return {
      data,
      totalItems,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil(totalItems / pagination.limit)
    }
  }

  create({ createdById, data }: { createdById: string | null; data: CreateUserBodyType }): Promise<UserType> {
    return this.prismaService.user.create({
      data: {
        ...data,
        createdById
      }
    })
  }

  delete(
    {
      id,
      deletedById
    }: {
      id: string
      deletedById: string
    },
    isHard?: boolean
  ): Promise<UserType> {
    return isHard
      ? this.prismaService.user.delete({
          where: {
            id
          }
        })
      : this.prismaService.user.update({
          where: {
            id,
            deletedAt: null
          },
          data: {
            deletedAt: new Date(),
            deletedById
          }
        })
  }
}
