// In src/shared/filters/http-exception.filter.ts
import { Logger, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common'
import { BaseExceptionFilter } from '@nestjs/core'
import { ZodSerializationException } from 'nestjs-zod'
import { Request, Response } from 'express'

@Catch(HttpException)
export class HttpExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name)

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()
    const status = exception.getStatus()

    // Log detailed information about the error
    this.logger.error(`
      Error ${status} - ${request.method} ${request.url}
      Headers: ${JSON.stringify(request.headers)}
      Body: ${JSON.stringify(request.body)}
      Query: ${JSON.stringify(request.query)}
      Error: ${exception.message}
      Stack: ${exception.stack}
    `)

    if (exception instanceof ZodSerializationException) {
      const zodError = exception.getZodError()
      console.error('ZodSerializationException Details:', JSON.stringify(zodError, null, 2))
      this.logger.error(`ZodSerializationException: ${JSON.stringify(zodError)}`)
    }

    // Pass the exception to the base filter for default handling
    super.catch(exception, host)
  }
}
