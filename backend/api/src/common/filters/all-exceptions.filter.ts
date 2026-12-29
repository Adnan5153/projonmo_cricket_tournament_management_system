import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

export interface ErrorEnvelope {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId?: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();

    const isHttp = exception instanceof HttpException;
    const statusCode = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    let error = isHttp ? exception.name : 'InternalServerError';
    let message: string | string[] = 'An unexpected error occurred';

    if (isHttp) {
      const resBody = exception.getResponse();
      if (typeof resBody === 'string') {
        message = resBody;
      } else if (typeof resBody === 'object' && resBody !== null) {
        const body = resBody as { message?: string | string[]; error?: string };
        message = body.message ?? message;
        error = body.error ?? error;
      }
    } else {
      // Never return internal DB/stack details to clients; log server-side only
      this.logger.error(
        JSON.stringify({
          event: 'unhandled_exception',
          method: request.method,
          path: request.originalUrl ?? request.url,
          requestId: request.requestId,
          errorName: exception instanceof Error ? exception.name : 'UnknownError',
          errorMessage:
            process.env.NODE_ENV === 'production'
              ? 'redacted'
              : exception instanceof Error
                ? exception.message
                : String(exception),
        }),
      );
    }

    const payload: ErrorEnvelope = {
      statusCode,
      error,
      message,
      path: request.originalUrl ?? request.url,
      timestamp: new Date().toISOString(),
      ...(request.requestId ? { requestId: request.requestId } : {}),
    };

    response.status(statusCode).json(payload);
  }
}
