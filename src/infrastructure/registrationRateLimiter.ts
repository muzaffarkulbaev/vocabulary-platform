export interface RegistrationRateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export class RegistrationRateLimiter {
  private readonly emailBuckets = new Map<string, Bucket>();
  private readonly ipBuckets = new Map<string, Bucket>();

  constructor(
    private readonly options = {
      windowMs: 60 * 60 * 1000,
      emailLimit: 5,
      ipLimit: 50
    }
  ) {}

  consume(
    normalizedEmail: string,
    ip: string | undefined,
    now = Date.now()
  ): RegistrationRateLimitResult {
    this.prune(now);
    const email = this.consumeBucket(
      this.emailBuckets,
      normalizedEmail,
      this.options.emailLimit,
      now
    );
    if (!email.allowed) {
      return email;
    }
    const ipKey = ip ?? 'unknown';
    const ipResult = this.consumeBucket(this.ipBuckets, ipKey, this.options.ipLimit, now);
    if (!ipResult.allowed) {
      return ipResult;
    }
    return { allowed: true };
  }

  private consumeBucket(
    buckets: Map<string, Bucket>,
    key: string,
    limit: number,
    now: number
  ): RegistrationRateLimitResult {
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + this.options.windowMs });
      return { allowed: true };
    }
    if (bucket.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
      };
    }
    bucket.count += 1;
    return { allowed: true };
  }

  private prune(now: number): void {
    for (const [key, bucket] of this.emailBuckets) {
      if (bucket.resetAt <= now) {
        this.emailBuckets.delete(key);
      }
    }
    for (const [key, bucket] of this.ipBuckets) {
      if (bucket.resetAt <= now) {
        this.ipBuckets.delete(key);
      }
    }
  }
}
