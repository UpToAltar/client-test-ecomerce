import { Injectable, OnModuleInit } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    super({
      log: ['info'],
      transactionOptions: {
        timeout: 15000,
        maxWait: 5000
      }
    })
  }
  async onModuleInit() {
    await this.$connect()
  }
}
