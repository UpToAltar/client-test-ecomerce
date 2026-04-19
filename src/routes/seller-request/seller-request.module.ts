import { Module } from '@nestjs/common'
import { SellerRequestController } from './seller-request.controller'
import { SellerRequestService } from './seller-request.service'
import { SellerRequestRepo } from './seller-request.repo'

@Module({
  controllers: [SellerRequestController],
  providers: [SellerRequestService, SellerRequestRepo]
})
export class SellerRequestModule {}
