import { Controller, Post, Get, Body, Query } from '@nestjs/common'
import { CategoryRelationMiningService } from './category-relation-mining.service'
import { IsPublic } from 'src/shared/decorators/auth.decorator'
import { PaginationQueryDTO } from 'src/shared/dtos/request.dto'

interface MiningConfigDto {
  minSupport?: number
  minConfidence?: number
  minLift?: number
  activityTypes?: string[]
  timeWindow?: number
}

@Controller('recommendation/mining')
@IsPublic()
export class CategoryRelationMiningController {
  constructor(private readonly miningService: CategoryRelationMiningService) {}

  /**
   * POST /recommendation/mining/run
   * Trigger category relation mining from user activity logs
   */
  @Post('run')
  async runMining(@Body() config: MiningConfigDto) {
    const result = await this.miningService.mineAndUpdateCategoryRelations(config)

    return {
      success: result.success,
      message: result.message,
      data: result.stats || null
    }
  }

  /**
   * GET /recommendation/mining/stats
   * Get current mining statistics
   */
  @Get('stats')
  async getStats() {
    const stats = await this.miningService.getMiningStats()

    return {
      success: true,
      message: 'Mining statistics retrieved',
      data: stats
    }
  }

  /**
   * GET /recommendation/mining/relations
   * Get all category relations with pagination
   */
  @Get('relations')
  async getCategoryRelations(@Query() query: PaginationQueryDTO) {
    const result = await this.miningService.getCategoryRelations(query)

    return {
      success: true,
      message: 'Category relations retrieved',
      data: result.data,
      metadata: result.metadata
    }
  }
}
