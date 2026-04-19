import { Test, TestingModule } from '@nestjs/testing'
import { RecommendationService } from './recommendation.service'
import { PrismaService } from 'src/shared/services/prisma.service'
import { UserActivityRepository } from 'src/shared/repositories/user-activity.repo'
import { ActivityType } from '@prisma/client'

describe('RecommendationService', () => {
  let service: RecommendationService
  let prismaService: PrismaService
  let userActivityRepo: UserActivityRepository

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecommendationService,
        {
          provide: PrismaService,
          useValue: {
            product: {
              findMany: jest.fn()
            },
            userActivityLog: {
              findMany: jest.fn()
            }
          }
        },
        {
          provide: UserActivityRepository,
          useValue: {
            findByUserId: jest.fn()
          }
        }
      ]
    }).compile()

    service = module.get<RecommendationService>(RecommendationService)
    prismaService = module.get<PrismaService>(PrismaService)
    userActivityRepo = module.get<UserActivityRepository>(UserActivityRepository)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  describe('getRecommendations', () => {
    it('should return popular products for users without activity history', async () => {
      const mockProducts = [
        {
          id: 'product-1',
          name: 'Product 1',
          description: 'Description 1',
          basePrice: 100,
          virtualPrice: 120,
          images: ['image1.jpg'],
          categoryId: 'cat-1',
          brandId: 'brand-1',
          brand: { id: 'brand-1', name: 'Brand 1', logo: 'logo1.jpg' },
          category: { id: 'cat-1', name: 'Category 1' },
          orders: [{ id: 'order-1' }, { id: 'order-2' }]
        }
      ]

      jest.spyOn(userActivityRepo, 'findByUserId').mockResolvedValue([])
      jest.spyOn(prismaService.product, 'findMany').mockResolvedValue(mockProducts as any)

      const result = await service.getRecommendations('user-1', 10)

      expect(result).toBeDefined()
      expect(Array.isArray(result)).toBe(true)
      expect(userActivityRepo.findByUserId).toHaveBeenCalledWith('user-1', 200)
    })

    it('should return personalized recommendations for users with activity history', async () => {
      const mockActivities = [
        {
          id: 'activity-1',
          userId: 'user-1',
          activityType: ActivityType.VIEW_PRODUCT,
          productId: 'product-1',
          product: {
            id: 'product-1',
            categoryId: 'cat-1',
            brandId: 'brand-1',
            basePrice: 100
          },
          createdAt: new Date()
        }
      ]

      const mockCandidateProducts = [
        {
          id: 'product-2',
          name: 'Product 2',
          description: 'Description 2',
          basePrice: 110,
          virtualPrice: 130,
          images: ['image2.jpg'],
          categoryId: 'cat-1',
          brandId: 'brand-1',
          brand: { id: 'brand-1', name: 'Brand 1', logo: 'logo1.jpg' },
          category: { id: 'cat-1', name: 'Category 1' }
        }
      ]

      jest.spyOn(userActivityRepo, 'findByUserId').mockResolvedValue(mockActivities as any)
      jest.spyOn(prismaService.product, 'findMany').mockResolvedValue(mockCandidateProducts as any)

      const result = await service.getRecommendations('user-1', 10)

      expect(result).toBeDefined()
      expect(Array.isArray(result)).toBe(true)
      expect(result.length).toBeGreaterThan(0)
    })

    it('should respect the limit parameter', async () => {
      const mockProducts = Array.from({ length: 50 }, (_, i) => ({
        id: `product-${i}`,
        name: `Product ${i}`,
        description: `Description ${i}`,
        basePrice: 100 + i,
        virtualPrice: 120 + i,
        images: [`image${i}.jpg`],
        categoryId: 'cat-1',
        brandId: 'brand-1',
        brand: { id: 'brand-1', name: 'Brand 1', logo: 'logo1.jpg' },
        category: { id: 'cat-1', name: 'Category 1' },
        orders: [{ id: `order-${i}` }]
      }))

      jest.spyOn(userActivityRepo, 'findByUserId').mockResolvedValue([])
      jest.spyOn(prismaService.product, 'findMany').mockResolvedValue(mockProducts as any)

      const limit = 10
      const result = await service.getRecommendations('user-1', limit)

      expect(result.length).toBeLessThanOrEqual(limit)
    })
  })
})
