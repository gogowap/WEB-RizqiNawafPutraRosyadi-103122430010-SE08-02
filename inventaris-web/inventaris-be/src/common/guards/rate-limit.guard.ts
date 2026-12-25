import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface HttpRequestLike {
  ip?: string;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const MAX_ENTRIES = 5_000;

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, RateLimitEntry>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<HttpRequestLike>();
    const clientKey = this.getClientKey(request);
    const now = Date.now();

    const current = this.hits.get(clientKey);
    if (!current || now >= current.resetAt) {
      if (this.hits.size >= MAX_ENTRIES) {
        this.pruneExpired(now);
      }
      this.hits.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
      return true;
    }

    if (current.count >= MAX_REQUESTS) {
      throw new HttpException(
        'Too Many Requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    current.count += 1;
    return true;
  }

  private getClientKey(request: HttpRequestLike): string {
    const forwarded = request.headers?.['x-forwarded-for'];
    const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    if (typeof raw === 'string') {
      const firstIp = raw.split(',')[0].trim();
      if (firstIp.length > 0) {
        return firstIp;
      }
    }
    return request.ip || request.socket?.remoteAddress || 'unknown';
  }

  private pruneExpired(now: number): void {
    for (const [key, entry] of this.hits) {
      if (now >= entry.resetAt) {
        this.hits.delete(key);
      }
    }
    if (this.hits.size >= MAX_ENTRIES) {
      const oldestKey = this.hits.keys().next().value;
      if (oldestKey !== undefined) {
        this.hits.delete(oldestKey);
      }
    }
  }
}