import { Controller, Get, Param, Query } from '@nestjs/common'
import { SkipThrottle } from '@nestjs/throttler'
import { GetRecommendationsQueryDTO, GetRecommendationsResType, GetProductRecommendationsQueryDTO } from 'src/routes/recommendation/recommendation.dto'
import { RecommendationService } from 'src/routes/recommendation/recommendation.service'
import { IsPublic } from 'src/shared/decorators/auth.decorator'

@SkipThrottle()
@Controller('recommend')
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @Get(':userId')
  @IsPublic()
  async getRecommendations(
    @Param('userId') userId: string,
    @Query() query: GetRecommendationsQueryDTO
  ): Promise<GetRecommendationsResType> {
    const recommendations = await this.recommendationService.getRecommendations(userId, query.limit)

    return {
      data: recommendations,
      total: recommendations.length,
      message: 'Get recommendations successfully'
    }
  }

  @Get('product/:productId')
  @IsPublic()
  async getProductRecommendations(
    @Param('productId') productId: string,
    @Query() query: GetProductRecommendationsQueryDTO
  ): Promise<GetRecommendationsResType> {
    const recommendations = await this.recommendationService.getProductRecommendations(productId, query.limit)

    return {
      data: recommendations,
      total: recommendations.length,
      message: 'Get product recommendations successfully'
    }
  }
}
