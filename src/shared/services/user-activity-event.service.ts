import { Injectable } from '@nestjs/common'
import { EventEmitter } from 'node:events'
import { ActivityType } from '@prisma/client'

export interface UserActivityEventPayload {
  userId: string
  activityType: ActivityType
  productId?: string
  skuId?: string
  orderId?: string
}

@Injectable()
export class UserActivityEventService extends EventEmitter {
  constructor() {
    super()
    // Set max listeners to prevent memory leak warnings
    this.setMaxListeners(100)
  }

  emitUserActivity(payload: UserActivityEventPayload) {
    this.emit('user-activity', payload)
  }
}
