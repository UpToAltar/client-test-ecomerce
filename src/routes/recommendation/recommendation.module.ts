import { Module } from '@nestjs/common'
import { RecommendationController } from 'src/routes/recommendation/recommendation.controller'
import { RecommendationService } from 'src/routes/recommendation/recommendation.service'
import { CategoryRelationMiningController } from 'src/routes/recommendation/category-relation-mining.controller'
import { CategoryRelationMiningService } from 'src/routes/recommendation/category-relation-mining.service'
import { UserActivityRepository } from 'src/shared/repositories/user-activity.repo'

@Module({
  controllers: [RecommendationController, CategoryRelationMiningController],
  providers: [RecommendationService, CategoryRelationMiningService, UserActivityRepository],
  exports: [RecommendationService, CategoryRelationMiningService]
})
export class RecommendationModule {}
