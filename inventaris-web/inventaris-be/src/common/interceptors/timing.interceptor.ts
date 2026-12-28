import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

const SLOW_REQUEST_MS = 500;

@Injectable()
export class TimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Timing');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const start = performance.now();
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    return next.handle().pipe(
      tap(() => {
        const durationMs = Math.round(performance.now() - start);
        if (!res.headersSent) {
          res.setHeader('X-Response-Time', `${durationMs}ms`);
        }
        if (durationMs >= SLOW_REQUEST_MS) {
          this.logger.warn(
            `Slow request: ${req.method} ${req.originalUrl} (${durationMs}ms)`,
          );
        }
      }),
    );
  }
}
