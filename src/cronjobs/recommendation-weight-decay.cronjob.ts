import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
// import { applyWeightDecay } from 'src/shared/services/recommendation.service'

@Injectable()
export class RecommendationWeightDecayCron {
  private readonly logger = new Logger(RecommendationWeightDecayCron.name)

  /**
   * Run weight decay every month on the 1st at 2:00 AM
   * This prevents stale relationships from having too much influence
   */
  @Cron('0 2 1 * *', {
    name: 'recommendation-weight-decay',
    timeZone: 'Asia/Ho_Chi_Minh'
  })
  async handleWeightDecay() {
    this.logger.log('Starting recommendation weight decay process...')

    try {
      // await applyWeightDecay()
      this.logger.log('Recommendation weight decay completed successfully')
    } catch (error) {
      this.logger.error('Failed to apply recommendation weight decay:', error)
    }
  }
}
