// import { CACHE_MANAGER } from '@nestjs/cache-manager'
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  Inject
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Cache } from 'cache-manager'
import { keyBy } from 'lodash'
import { REQUEST_ROLE_PERMISSIONS, REQUEST_USER_KEY, AuthType } from 'src/shared/constants/auth.constant'
import { HTTPMethod } from 'src/shared/constants/role.constant'
import { RolePermissionsType } from 'src/shared/models/shared-role.model'
import { PrismaService } from 'src/shared/services/prisma.service'
import { TokenService } from 'src/shared/services/token.service'
import { AccessTokenPayload } from 'src/shared/types/jwt.type'
import { AUTH_TYPE_KEY, AuthTypeDecoratorPayload } from 'src/shared/decorators/auth.decorator'

type Permission = RolePermissionsType['permissions'][number]
type CachedRole = RolePermissionsType & {
  permissions: {
    [key: string]: Permission
  }
}

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenService,
    private readonly prismaService: PrismaService
    // @Inject(CACHE_MANAGER) private cacheManager: Cache
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is public (@IsPublic decorator)
    const authTypePayload = this.reflector.getAllAndOverride<AuthTypeDecoratorPayload>(AUTH_TYPE_KEY, [
      context.getHandler(),
      context.getClass()
    ])

    // If authType is None (public route), skip authentication
    if (authTypePayload?.authTypes?.includes(AuthType.None)) {
      return true
    }

    const request = context.switchToHttp().getRequest()
    // Extract và validate token
    const decodedAccessToken = await this.extractAndValidateToken(request)

    // Check user permission
    await this.validateUserPermission(decodedAccessToken, request)
    return true
  }

  private async extractAndValidateToken(request: any): Promise<AccessTokenPayload> {
    const accessToken = this.extractAccessTokenFromHeader(request)
    try {
      const decodedAccessToken = await this.tokenService.verifyAccessToken(accessToken)

      request[REQUEST_USER_KEY] = decodedAccessToken
      return decodedAccessToken
    } catch {
      throw new UnauthorizedException('Error.InvalidAccessToken')
    }
  }

  private extractAccessTokenFromHeader(request: any): string {
    const accessToken = request.headers.authorization?.split(' ')[1]
    if (!accessToken) {
      throw new UnauthorizedException('Error.MissingAccessToken')
    }
    return accessToken
  }

  private async validateUserPermission(decodedAccessToken: AccessTokenPayload, request: any): Promise<void> {
    const roleId: string = decodedAccessToken.roleId
    const path: string = request.route.path
    const method = request.method as keyof typeof HTTPMethod
    // const cacheKey = `role:${roleId}`
    // // 1. Thử lấy từ cache
    // let cachedRole = await this.cacheManager.get<CachedRole>(cacheKey)
    // // 2. Nếu không có trong cache, thì truy vấn từ cơ sở dữ liệu
    // if (cachedRole === null) {
    //   const role = await this.prismaService.role
    //     .findUniqueOrThrow({
    //       where: {
    //         id: roleId,
    //         deletedAt: null,
    //         isActive: true
    //       },
    //       include: {
    //         permissions: {
    //           where: {
    //             deletedAt: null
    //           }
    //         }
    //       }
    //     })
    //     .catch(() => {
    //       throw new ForbiddenException()
    //     })

    //   const permissionObject = keyBy(
    //     role.permissions,
    //     (permission) => `${permission.path}:${permission.method}`
    //   ) as CachedRole['permissions']
    //   cachedRole = { ...role, permissions: permissionObject }
    //   await this.cacheManager.set(cacheKey, cachedRole, 1000 * 60 * 60) // Cache for 1 hour

    //   request[REQUEST_ROLE_PERMISSIONS] = role
    // }

    const role = await this.prismaService.role
      .findUniqueOrThrow({
        where: {
          id: roleId,
          deletedAt: null,
          isActive: true
        },
        include: {
          permissions: {
            where: {
              deletedAt: null
            }
          }
        }
      })
      .catch(() => {
        throw new ForbiddenException()
      })

    const permissionObject = keyBy(
      role.permissions,
      (permission) => `${permission.path}:${permission.method}`
    ) as CachedRole['permissions']
    const cachedRole = { ...role, permissions: permissionObject }

    // 3. Kiểm tra quyền truy cập
    // TODO: Re-enable permission check after adding permissions to database
    // const canAccess: Permission | undefined = cachedRole.permissions[`${path}:${method}`]
    // if (!canAccess) {
    //   throw new ForbiddenException()
    // }
  }
}
