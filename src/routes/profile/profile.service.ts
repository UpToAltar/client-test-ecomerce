import { Injectable } from '@nestjs/common'
import { InvalidPasswordException, NotFoundRecordException } from 'src/shared/error'
import {
  ChangePasswordBodyType,
  UpdateMeBodyType,
  CreateAddressBodyType,
  UpdateAddressBodyType,
  GetUserAddressesResType,
  GetUserAddressDetailResType
} from './profile.model'
import { SharedUserRepository } from 'src/shared/repositories/shared-user.repo'
import { HashingService } from 'src/shared/services/hashing.service'
import { isUniqueConstraintPrismaError } from 'src/shared/helpers'
import { AccessTokenPayload } from 'src/shared/types/jwt.type'

@Injectable()
export class ProfileService {
  constructor(
    private readonly sharedUserRepository: SharedUserRepository,
    private readonly hashingService: HashingService
  ) {}

  async getProfile(userId: string) {
    const user = await this.sharedUserRepository.findUniqueIncludeRolePermissions({
      id: userId
    })

    if (!user) {
      throw NotFoundRecordException
    }

    // Get user statistics
    const statistics = await this.sharedUserRepository.getUserStatistics(userId)

    return {
      ...user,
      statistics
    }
  }

  async updateProfile({ userId, body }: { userId: string; body: UpdateMeBodyType }) {
    try {
      return await this.sharedUserRepository.update(
        { id: userId },
        {
          ...body,
          updatedById: userId
        }
      )
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw NotFoundRecordException
      }
      throw error
    }
  }

  async changePassword({
    user,
    body
  }: {
    user: AccessTokenPayload
    body: Omit<ChangePasswordBodyType, 'confirmNewPassword'>
  }) {
    try {
      const { password, newPassword } = body
      const userData = await this.sharedUserRepository.findUnique({
        id: user.userId
      })
      if (!userData) {
        throw NotFoundRecordException
      }
      const isPasswordMatch = await this.hashingService.compare(password, userData.password)
      if (!isPasswordMatch) {
        throw InvalidPasswordException
      }
      const hashedPassword = await this.hashingService.hash(newPassword)

      await this.sharedUserRepository.update(
        { id: user.userId },
        {
          password: hashedPassword,
          updatedById: user.userId
        }
      )
      return {
        message: 'Password changed successfully'
      }
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw NotFoundRecordException
      }
      throw error
    }
  }

  async getAddresses(user: AccessTokenPayload): Promise<GetUserAddressesResType> {
    const addresses = await this.sharedUserRepository.listAddressesByUserId(user.userId)
    return {
      message: 'User addresses fetched successfully',
      data: addresses
    }
  }

  async getAddressById(addressId: string, user: AccessTokenPayload): Promise<GetUserAddressDetailResType> {
    const address = await this.sharedUserRepository.findAddressById(addressId, user.userId)
    if (!address) {
      throw NotFoundRecordException
    }
    return {
      message: 'User address fetched successfully',
      data: address
    }
  }

  async createAddress(data: CreateAddressBodyType, user: AccessTokenPayload): Promise<GetUserAddressDetailResType> {
    const address = await this.sharedUserRepository.createAddress(data, user.userId)
    return {
      message: "Create user's address successfully",
      data: address
    }
  }

  async updateAddress(
    addressId: string,
    data: UpdateAddressBodyType,
    user: AccessTokenPayload
  ): Promise<GetUserAddressDetailResType> {
    const address = await this.sharedUserRepository.updateAddress(addressId, data, user.userId)
    return {
      message: "Update user's address successfully",
      data: address
    }
  }

  async deleteAddress(addressId: string, user: AccessTokenPayload) {
    await this.sharedUserRepository.deleteAddress(addressId, user.userId)
    return {
      message: "Delete user's address successfully"
    }
  }
}
