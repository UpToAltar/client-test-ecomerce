import { BadRequestException, NotFoundException } from '@nestjs/common'

export const SellerRequestAlreadyExistsException = new BadRequestException([
  {
    message: 'Bạn đã gửi yêu cầu trở thành seller trước đó',
    path: 'sellerRequest'
  }
])

export const SellerRequestNotFoundException = new NotFoundException([
  {
    message: 'Không tìm thấy yêu cầu seller',
    path: 'sellerRequest'
  }
])

export const SellerRequestAlreadyProcessedException = new BadRequestException([
  {
    message: 'Yêu cầu này đã được xử lý trước đó',
    path: 'sellerRequest'
  }
])

export const AlreadySellerException = new BadRequestException([
  {
    message: 'Bạn đã là seller rồi',
    path: 'user'
  }
])

export const SellerRoleNotFoundException = new NotFoundException([
  {
    message: 'Không tìm thấy role Seller trong hệ thống',
    path: 'role'
  }
])
