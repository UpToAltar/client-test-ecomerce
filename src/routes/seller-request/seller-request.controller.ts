import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { SellerRequestService } from './seller-request.service'
import { ActiveUser } from 'src/shared/decorators/active-user.decorator'
import {
  CreateSellerRequestBodyDTO,
  CreateSellerRequestResDTO,
  GetMySellerRequestResDTO,
  GetSellerRequestsQueryDTO,
  GetSellerRequestsResDTO,
  ApproveSellerRequestParamsDTO,
  RejectSellerRequestBodyDTO,
  ApproveSellerRequestResDTO
} from './seller-request.dto'
import { RoleName } from 'src/shared/constants/role.constant'
import { AccessTokenPayload } from 'src/shared/types/jwt.type'

@Controller('seller-requests')
export class SellerRequestController {
  constructor(private readonly sellerRequestService: SellerRequestService) {}

  // User tạo request
  @Post()
  // @ZodSerializerDto(CreateSellerRequestResDTO)
  create(@ActiveUser('userId') userId: string, @Body() body: CreateSellerRequestBodyDTO) {
    return this.sellerRequestService.create(userId, body)
  }

  // User xem request của mình
  @Get('my-request')
  // @ZodSerializerDto(GetMySellerRequestResDTO)
  getMyRequest(@ActiveUser('userId') userId: string) {
    return this.sellerRequestService.getMyRequest(userId)
  }

  // Admin lấy danh sách tất cả requests
  @Get()
  // @ZodSerializerDto(GetSellerRequestsResDTO)
  list(@Query() query: GetSellerRequestsQueryDTO, @ActiveUser() user: AccessTokenPayload) {
    // Check if admin
    const roleName = user.roleName
    console.log('Role Name:', roleName)
    if (roleName !== RoleName.Admin) {
      throw new Error('Only admin can view all seller requests')
    }
    return this.sellerRequestService.list(query)
  }

  // Admin duyệt request
  @Put(':requestId/approve')
  // @ZodSerializerDto(ApproveSellerRequestResDTO)
  approve(
    @Param() params: ApproveSellerRequestParamsDTO,
    @ActiveUser('userId') adminId: string,
    @ActiveUser() user: AccessTokenPayload
  ) {
    const roleName = user.roleName
    if (roleName !== RoleName.Admin) {
      throw new Error('Only admin can approve seller requests')
    }
    return this.sellerRequestService.approve(params.requestId, adminId)
  }

  // Admin từ chối request
  @Put(':requestId/reject')
  // @ZodSerializerDto(ApproveSellerRequestResDTO)
  reject(
    @Param() params: ApproveSellerRequestParamsDTO,
    @Body() body: RejectSellerRequestBodyDTO,
    @ActiveUser('userId') adminId: string,
    @ActiveUser() user: AccessTokenPayload
  ) {
    const roleName = user.roleName
    if (roleName !== RoleName.Admin) {
      throw new Error('Only admin can reject seller requests')
    }
    return this.sellerRequestService.reject(params.requestId, adminId, body)
  }
}
