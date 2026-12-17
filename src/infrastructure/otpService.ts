import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

export class OtpService {
  constructor(private readonly pepper: string) {}

  generate(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  hash(code: string): string {
    return createHmac('sha256', this.pepper).update(code, 'utf8').digest('hex');
  }

  verify(storedHash: string, code: string): boolean {
    const candidate = this.hash(code);
    const stored = Buffer.from(storedHash, 'hex');
    const generated = Buffer.from(candidate, 'hex');
    if (stored.length !== generated.length) {
      return false;
    }
    return timingSafeEqual(stored, generated);
  }
}
