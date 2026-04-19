import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { UserActivityEventService, UserActivityEventPayload } from './user-activity-event.service'
import { UserActivityRepository } from '../repositories/user-activity.repo'

@Injectable()
export class UserActivityListenerService implements OnModuleInit {
  private readonly logger = new Logger(UserActivityListenerService.name)

  constructor(
    private readonly userActivityEventService: UserActivityEventService,
    private readonly userActivityRepository: UserActivityRepository
  ) {}

  onModuleInit() {
    // Register the listener when the module is initialized
    this.userActivityEventService.on('user-activity', this.handleUserActivity.bind(this))
    this.logger.log('User activity listener registered')
  }

  private async handleUserActivity(payload: UserActivityEventPayload) {
    try {
      await this.userActivityRepository.create(payload)
      this.logger.debug(`User activity logged: ${payload.activityType} by user ${payload.userId}`)
    } catch (error) {
      // Log the error but don't throw - we don't want to break the main flow
      this.logger.error(`Failed to log user activity: ${error.message}`, error.stack)
    }
  }
}
