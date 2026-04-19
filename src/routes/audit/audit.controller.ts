import { Controller, Get, Query, Param } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { AuditService } from './audit.service'
import { GetUserActivityLogsQueryDTO, GetUserActivityLogsResDTO, GetUserActivityStatsResDTO } from './audit.dto'
import { IsPublic } from 'src/shared/decorators/auth.decorator'

@Controller('audit')
@IsPublic()
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('activity-logs')
  //   @ZodSerializerDto(GetUserActivityLogsResDTO)
  list(@Query() query: GetUserActivityLogsQueryDTO) {
    return this.auditService.list(query)
  }

  @Get('stats')
  @ZodSerializerDto(GetUserActivityStatsResDTO)
  getStats() {
    return this.auditService.getStats()
  }

  @Get('users/:userId/summary')
  getUserActivitySummary(@Param('userId') userId: string) {
    return this.auditService.getUserActivitySummary(userId)
  }

  @Get('trends')
  getActivityTrends(@Query('days') days?: number) {
    return this.auditService.getActivityTrends(days)
  }
}
