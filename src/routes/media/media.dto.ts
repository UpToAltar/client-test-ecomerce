import { createZodDto } from 'nestjs-zod'
import {
  PresignedUploadFileBodySchema,
  PresignedUploadFileResSchema,
  UploadFilesResSchema
} from 'src/routes/media/media.model'
import { BaseResponseSchema } from 'src/shared/models/response.model'

export class PresignedUploadFileBodyDTO extends createZodDto(PresignedUploadFileBodySchema) {}

export class UploadFilesResDTO extends createZodDto(BaseResponseSchema(UploadFilesResSchema)) {}

export class PresignedUploadFileResDTO extends createZodDto(BaseResponseSchema(PresignedUploadFileResSchema)) {}
