import { createZodDto } from 'nestjs-zod'
import { CreateRecurlyPaymentBodySchema, CreateRecurlyPaymentResSchema, GetSavedCardsResSchema } from './recurly.model'

export class CreateRecurlyPaymentBodyDTO extends createZodDto(CreateRecurlyPaymentBodySchema) {}
export class CreateRecurlyPaymentResDTO extends createZodDto(CreateRecurlyPaymentResSchema) {}
export class GetSavedCardsResDTO extends createZodDto(GetSavedCardsResSchema) {}
