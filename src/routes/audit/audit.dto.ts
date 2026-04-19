import { createZodDto } from 'nestjs-zod'
import {
  GetUserActivityLogsQuerySchema,
  GetUserActivityLogsResSchema,
  GetUserActivityStatsResSchema
} from './audit.model'

export class GetUserActivityLogsQueryDTO extends createZodDto(GetUserActivityLogsQuerySchema) {}
export class GetUserActivityLogsResDTO extends createZodDto(GetUserActivityLogsResSchema) {}
export class GetUserActivityStatsResDTO extends createZodDto(GetUserActivityStatsResSchema) {}
