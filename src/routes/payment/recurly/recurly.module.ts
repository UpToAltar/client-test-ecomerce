import { Module } from '@nestjs/common'
import { RecurlyService } from './recurly.service'
import { RecurlyController } from './recurly.controller'
import { RecurlyRepo } from './recurly.repo'
import { ConfigModule } from '@nestjs/config'

@Module({
  imports: [ConfigModule],
  providers: [RecurlyService, RecurlyRepo],
  controllers: [RecurlyController]
})
export class RecurlyModule {}
