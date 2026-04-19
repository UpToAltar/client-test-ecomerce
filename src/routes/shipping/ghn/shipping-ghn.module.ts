import { Module } from '@nestjs/common'
// import { BullModule } from '@nestjs/bullmq'
import { ShippingController } from './shipping-ghn.controller'
import { ShippingService } from './shipping-ghn.service'
import { ShippingRepo } from './shipping-ghn.repo'
// import { ShippingConsumer } from 'src/shared/queue/consumer/shipping.consumer'
// import { SHIPPING_QUEUE_NAME } from 'src/shared/constants/queue.constant'
import { ConfigModule } from '@nestjs/config'

@Module({
  imports: [
    ConfigModule
    // BullModule.registerQueue({
    //   name: SHIPPING_QUEUE_NAME
    // })
  ],
  providers: [ShippingService, ShippingRepo], // Removed ShippingConsumer
  controllers: [ShippingController],
  exports: [ShippingService]
})
export class ShippingModule {}
