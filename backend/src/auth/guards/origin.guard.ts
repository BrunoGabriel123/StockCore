import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const allowed = (
      this.config.get<string>('CORS_ORIGIN') ??
      'http://127.0.0.1:3001,http://localhost:3001,http://127.0.0.1:3000,http://localhost:3000'
    )
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);

    const origin = req.headers.origin;
    const referer = req.headers.referer;
    if (origin && allowed.includes(origin)) {
      return true;
    }
    if (referer) {
      const ok = allowed.some((base) => referer.startsWith(base));
      if (ok) {
        return true;
      }
    }
    if (!origin && !referer && process.env.NODE_ENV !== 'production') {
      return true;
    }
    throw new ForbiddenException('Origem não permitida.');
  }
}