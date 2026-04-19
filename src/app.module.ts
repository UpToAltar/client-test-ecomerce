import { Module } from '@nestjs/common'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { SharedModule } from 'src/shared/shared.module'
import { AuthModule } from 'src/routes/auth/auth.module'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core'
import CustomZodValidationPipe from 'src/shared/pipes/custom-zod-validation.pipe'
import { ZodSerializerInterceptor } from 'nestjs-zod'
import { HttpExceptionFilter } from 'src/shared/filters/http-exception.filter'
import { PermissionModule } from 'src/routes/permission/permission.module'
import { RoleModule } from 'src/routes/role/role.module'
import { ProfileModule } from 'src/routes/profile/profile.module'
import { UserModule } from 'src/routes/user/user.module'
import { MediaModule } from 'src/routes/media/media.module'
import { BrandModule } from 'src/routes/brand/brand.module'
import { AcceptLanguageResolver, I18nModule, QueryResolver } from 'nestjs-i18n'
import path from 'path'
import { CategoryModule } from 'src/routes/category/category.module'
import { ProductModule } from 'src/routes/product/product.module'
import { CartModule } from 'src/routes/cart/cart.module'
import { OrderModule } from 'src/routes/order/order.module'
// import { BullModule } from '@nestjs/bullmq'
// import envConfig from 'src/shared/config'
import { WebsocketModule } from 'src/websockets/websocket.module'
// import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { ThrottlerModule } from '@nestjs/throttler'
import { ThrottlerBehindProxyGuard } from 'src/shared/guards/throttler-behind-proxy.guard'
import { ReviewModule } from 'src/routes/review/review.module'
import { ScheduleModule } from '@nestjs/schedule'
import { RemoveRefreshTokenCronjob } from 'src/cronjobs/remove-refresh-token.cronjob'
// import { CacheModule } from '@nestjs/cache-manager'
// import { createKeyv } from '@keyv/redis'
import { LoggerModule } from 'nestjs-pino'
import pino from 'pino'
import { TransformInterceptor } from './shared/interceptor/transform.interceptor'
import { VNPayModule } from './routes/payment/vnpay/vnpay.module'
// import { PaymentConsumer } from './shared/queue/consumer/payment.consumer'
import { ShippingModule } from './routes/shipping/ghn/shipping-ghn.module'
import { RecurlyModule } from './routes/payment/recurly/recurly.module'
import { SellerRequestModule } from './routes/seller-request/seller-request.module'
import { DiscountModule } from './routes/discount/discount.module'
import { AuditModule } from './routes/audit/audit.module'
import { RecommendationModule } from './routes/recommendation/recommendation.module'

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        serializers: {
          req(req: any) {
            return {
              method: req.method,
              url: req.url,
              query: req.query,
              params: req.params
            }
          },
          res(res: any) {
            return {
              statusCode: res.statusCode
            }
          },
          err: pino.stdSerializers.err
        }
      }
    }),
    // CacheModule.registerAsync({
    //   isGlobal: true,
    //   useFactory: () => {
    //     return {
    //       stores: [createKeyv(envConfig.REDIS_URL)]
    //     }
    //   }
    // }),
    ScheduleModule.forRoot(),
    // BullModule.forRoot({
    //   connection: {
    //     url: envConfig.REDIS_URL
    //   }
    // }),
    I18nModule.forRoot({
      fallbackLanguage: 'en',
      loaderOptions: {
        path: path.resolve('src/i18n/'),
        watch: true
      },
      resolvers: [{ use: QueryResolver, options: ['lang'] }, AcceptLanguageResolver],
      typesOutputPath: path.resolve('src/generated/i18n.generated.ts')
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'short',
          ttl: 60000, // 1 minute
          limit: 500
        },
        {
          name: 'long',
          ttl: 120000, // 2 minutes
          limit: 700
        }
      ]
    }),
    WebsocketModule,
    SharedModule,
    AuthModule,
    PermissionModule,
    RoleModule,
    ProfileModule,
    UserModule,
    MediaModule,
    BrandModule,
    CategoryModule,
    ProductModule,
    CartModule,
    OrderModule,
    VNPayModule,
    ReviewModule,
    ShippingModule,
    RecurlyModule,
    SellerRequestModule,
    DiscountModule,
    AuditModule,
    RecommendationModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useClass: CustomZodValidationPipe
    },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerBehindProxyGuard
    },
    // PaymentConsumer,
    RemoveRefreshTokenCronjob
  ]
})
export class AppModule {}
