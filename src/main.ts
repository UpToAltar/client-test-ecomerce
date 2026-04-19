import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { NestExpressApplication } from '@nestjs/platform-express'
import { WebsocketAdapter } from 'src/websockets/websocket.adapter'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { patchNestJsSwagger } from 'nestjs-zod'
import helmet from 'helmet'
import { Logger } from 'nestjs-pino'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true })
  const corsOrigins = process.env.APP_CORS_ORIGINS
    ? process.env.APP_CORS_ORIGINS.split(',').map((origin: string): string => origin.trim())
    : ['*']
  app.useLogger(app.get(Logger))
  app.set('trust proxy', 'loopback') // Trust requests from the loopback address
  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'x-csrf-token', 'X-CSRF-Token'],
    credentials: true,
    exposedHeaders: ['Content-Range', 'X-Content-Range']
  })
  app.use(helmet())
  // app.useGlobalInterceptors(new LoggingInterceptor())
  patchNestJsSwagger()
  const config = new DocumentBuilder()
    .setTitle('Ecommerce API')
    .setDescription('The API for the ecommerce application')
    .setVersion('1.0')
    .addBearerAuth()
    .addApiKey(
      {
        name: 'authorization',
        type: 'apiKey'
      },
      'payment-api-key'
    )
    .build()
  const documentFactory = () => SwaggerModule.createDocument(app, config)
  SwaggerModule.setup('api', app, documentFactory, {
    swaggerOptions: {
      persistAuthorization: true
    }
  })

  const websocketAdapter = new WebsocketAdapter(app)
  // await websocketAdapter.connectToRedis()
  app.useWebSocketAdapter(websocketAdapter)

  await app.listen(process.env.PORT ?? 3000)
}
bootstrap()
