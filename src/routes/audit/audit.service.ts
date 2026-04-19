import { Injectable } from '@nestjs/common'
import { AuditRepository } from './audit.repo'
import { GetUserActivityLogsQueryType } from './audit.model'

@Injectable()
export class AuditService {
  constructor(private readonly auditRepository: AuditRepository) {}

  async list(query: GetUserActivityLogsQueryType) {
    return this.auditRepository.list(query)
  }

  async getStats() {
    return this.auditRepository.getStats()
  }

  async getUserActivitySummary(userId: string) {
    return this.auditRepository.getUserActivitySummary(userId)
  }

  async getActivityTrends(days?: number) {
    return this.auditRepository.getActivityTrends(days)
  }
}
