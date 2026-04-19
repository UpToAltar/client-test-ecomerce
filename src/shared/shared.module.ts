import { Global, Module } from '@nestjs/common'
import { PrismaService } from 'src/shared/services/prisma.service'
import { HashingService } from './services/hashing.service'
import { TokenService } from './services/token.service'
import { JwtModule } from '@nestjs/jwt'
import { AccessTokenGuard } from 'src/shared/guards/access-token.guard'
import { PaymentAPIKeyGuard } from 'src/shared/guards/payment-api-key.guard'
import { APP_GUARD } from '@nestjs/core'
import { AuthenticationGuard } from 'src/shared/guards/authentication.guard'
import { SharedUserRepository } from 'src/shared/repositories/shared-user.repo'
import { EmailService } from 'src/shared/services/email.service'
import { TwoFactorService } from 'src/shared/services/2fa.service'
import { SharedRoleRepository } from 'src/shared/repositories/shared-role.repo'
import { S3Service } from 'src/shared/services/s3.service'
import { SharedPaymentRepository } from './repositories/shared-payment.repo'
import { SharedWebsocketRepository } from './repositories/shared-websocket.repo'
import { ScheduleModule } from '@nestjs/schedule'
// import { BullModule } from '@nestjs/bullmq'
// import { CacheModule } from '@nestjs/cache-manager'
import { ConfigModule, ConfigService } from '@nestjs/config'
// import { createKeyv } from '@keyv/redis'
// import { PaymentProducer } from './queue/producer/payment.producer'
// import { ShippingProducer } from './queue/producer/shipping.producer'
// import { PAYMENT_QUEUE_NAME, SHIPPING_QUEUE_NAME } from './constants/queue.constant'
// import { PaymentConsumer } from './queue/consumer/payment.consumer'
// import { ShippingConsumer } from './queue/consumer/shipping.consumer'
import { PricingService } from './services/pricing.service'
import { Ghn } from 'giaohangnhanh'
import { GHN_CLIENT } from './constants/shipping.constants'
import { SharedOrderRepository } from './repositories/shared-order.repo'
import { SharedDiscountRepository } from './repositories/shared-discount.repo'
import { SharedShippingRepository } from './repositories/shared-shipping.repo'
import { UserActivityRepository } from './repositories/user-activity.repo'
import { UserActivityEventService } from './services/user-activity-event.service'
import { UserActivityListenerService } from './services/user-activity-listener.service'
// import { OrderProducer } from './queue/producer/order.producer'

const sharedServices = [
  PrismaService,
  HashingService,
  TokenService,
  EmailService,
  SharedUserRepository,
  TwoFactorService,
  SharedRoleRepository,
  SharedPaymentRepository,
  SharedWebsocketRepository,
  S3Service,

  // PaymentProducer,
  // ShippingProducer,
  // OrderProducer,

  // PaymentConsumer,
  // ShippingConsumer,
  PricingService,

  SharedOrderRepository,
  SharedDiscountRepository,
  SharedShippingRepository,
  UserActivityRepository,
  UserActivityEventService,
  UserActivityListenerService
]

@Global()
@Module({
  providers: [
    ...sharedServices,
    AccessTokenGuard,
    PaymentAPIKeyGuard,
    {
      provide: APP_GUARD,
      useClass: AuthenticationGuard
    },
    {
      provide: GHN_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const token = configService.getOrThrow<string>('GHN_TOKEN')
        const shopId = configService.getOrThrow<number>('GHN_SHOP_ID')
        const host = configService.getOrThrow<string>('GHN_HOST')
        const testMode = configService.getOrThrow<boolean>('GHN_TEST_MODE')
        const trackingHost = configService.getOrThrow<string>('GHN_TRACKING_HOST')
        return new Ghn({ token, shopId, host, testMode, trackingHost })
      }
    }
  ],
  exports: [...sharedServices, GHN_CLIENT],
  imports: [
    ConfigModule,
    // ConfigModule.forRoot({
    //   load: configs,
    //   isGlobal: true,
    //   cache: true,
    //   envFilePath: ['.env'],
    //   expandVariables: true
    // }),

    // LoggerModule.forRootAsync({
    //   imports: [ConfigModule],
    //   inject: [ConfigService],
    //   useFactory: createLoggerConfig
    // }),

    ScheduleModule.forRoot(),

    // CacheModule.registerAsync({
    //   isGlobal: true,
    //   useFactory: (configService: ConfigService) => {
    //     const redisUrl = configService.get('redis.url') || process.env.REDIS_URL
    //     const keyPrefix = configService.get('redis.keyPrefix') || 'shopsifu:'

    //     return {
    //       stores: [createKeyv(redisUrl, { namespace: keyPrefix })]
    //     }
    //   },
    //   inject: [ConfigService]
    // }),

    // BullModule.forRootAsync({
    //   imports: [ConfigModule],
    //   useFactory: (configService: ConfigService) => ({
    //     connection: {
    //       url: configService.get('redis.url') || process.env.REDIS_URL,
    //       tls: configService.get('redis.tls') || undefined,
    //       requireAuth: configService.get('redis.requireAuth') || false
    //     },
    //     prefix: 'shopsifu:bull'
    //   }),
    //   inject: [ConfigService]
    // }),

    // BullModule.registerQueue({
    //   name: PAYMENT_QUEUE_NAME
    // }),

    // BullModule.registerQueue({
    //   name: SHIPPING_QUEUE_NAME
    // }),

    JwtModule
  ]
})
export class SharedModule {}
