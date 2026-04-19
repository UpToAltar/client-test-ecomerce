import { Controller, Post, Body, Get } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { RecurlyService } from './recurly.service'
import { ActiveUser } from 'src/shared/decorators/active-user.decorator'
import { AccessTokenPayload } from 'src/shared/types/jwt.type'
import { CreateRecurlyPaymentBodyDTO, CreateRecurlyPaymentResDTO, GetSavedCardsResDTO } from './recurly.dto'

@Controller('payment/recurly')
export class RecurlyController {
  constructor(private readonly recurlyService: RecurlyService) {}

  @Get('billing-info')
  // @ZodSerializerDto(GetSavedCardsResDTO)
  async getSavedCards(@ActiveUser() user: AccessTokenPayload) {
    return this.recurlyService.getSavedCards(user)
  }

  @Post('process-payment')
  // @ZodSerializerDto(CreateRecurlyPaymentResDTO)
  async processPayment(@Body() paymentData: CreateRecurlyPaymentBodyDTO, @ActiveUser() user: AccessTokenPayload) {
    return this.recurlyService.processPayment(paymentData, user)
  }
}
