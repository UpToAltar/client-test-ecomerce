import { Injectable, Logger } from '@nestjs/common'
import { SellerRequestRepo } from './seller-request.repo'
import {
  CreateSellerRequestBodyType,
  GetSellerRequestsQueryType,
  RejectSellerRequestBodyType
} from './seller-request.model'
import {
  AlreadySellerException,
  SellerRequestAlreadyExistsException,
  SellerRequestAlreadyProcessedException,
  SellerRequestNotFoundException,
  SellerRoleNotFoundException
} from './seller-request.error'
import { PrismaService } from 'src/shared/services/prisma.service'
import { RoleName } from 'src/shared/constants/role.constant'

@Injectable()
export class SellerRequestService {
  private readonly logger = new Logger(SellerRequestService.name)

  constructor(
    private readonly sellerRequestRepo: SellerRequestRepo,
    private readonly prismaService: PrismaService
  ) {}

  async create(userId: string, data: CreateSellerRequestBodyType) {
    // Kiểm tra user đã là seller chưa
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      include: { role: true }
    })

    if (user?.role.name === RoleName.Seller) {
      throw AlreadySellerException
    }

    // Kiểm tra đã có request pending chưa
    const existingRequest = await this.sellerRequestRepo.findByUserId(userId)
    if (existingRequest) {
      throw SellerRequestAlreadyExistsException
    }

    const request = await this.sellerRequestRepo.create(userId, data)

    return request
  }

  async getMyRequest(userId: string) {
    const request = await this.sellerRequestRepo.findMyRequest(userId)

    return request
  }

  async list(query: GetSellerRequestsQueryType) {
    const result = await this.sellerRequestRepo.list(query)

    return result
  }

  async approve(requestId: string, adminId: string) {
    const request = await this.sellerRequestRepo.findById(requestId)

    if (!request) {
      throw SellerRequestNotFoundException
    }

    if (request.status !== 'PENDING') {
      throw SellerRequestAlreadyProcessedException
    }

    // Lấy seller role
    const sellerRole = await this.prismaService.role.findFirst({
      where: { name: RoleName.Seller }
    })

    if (!sellerRole) {
      throw SellerRoleNotFoundException
    }

    // Transaction: Approve request + Update user role
    const [updatedRequest] = await this.prismaService.$transaction([
      this.prismaService.sellerRequest.update({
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
      }),
      this.prismaService.user.update({
        where: { id: request.userId },
        data: {
          roleId: sellerRole.id,
          updatedById: adminId
        }
      })
    ])

    this.logger.log(`[SELLER_REQUEST] Approved request ${requestId} for user ${request.userId}`)

    return updatedRequest
  }

  async reject(requestId: string, adminId: string, data: RejectSellerRequestBodyType) {
    const request = await this.sellerRequestRepo.findById(requestId)

    if (!request) {
      throw SellerRequestNotFoundException
    }

    if (request.status !== 'PENDING') {
      throw SellerRequestAlreadyProcessedException
    }

    const updatedRequest = await this.sellerRequestRepo.reject(requestId, adminId, data.rejectionReason)

    this.logger.log(`[SELLER_REQUEST] Rejected request ${requestId} for user ${request.userId}`)

    return updatedRequest
  }
}
