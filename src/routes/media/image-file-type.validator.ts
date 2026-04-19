import { FileValidator } from '@nestjs/common'

export class ImageFileTypeValidator extends FileValidator {
  private allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']

  constructor() {
    super({})
  }

  buildErrorMessage(): string {
    return `File type must be one of: ${this.allowedMimeTypes.join(', ')}`
  }

  isValid(file?: Express.Multer.File): boolean {
    if (!file) {
      return false
    }

    return this.allowedMimeTypes.includes(file.mimetype)
  }
}
