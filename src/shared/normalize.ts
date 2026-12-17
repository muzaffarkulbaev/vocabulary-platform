import { createHash, randomBytes } from 'node:crypto';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeText(value: string): string {
  return value.normalize('NFKC').replace(/\s+/gu, ' ').trim();
}

export function normalizeTerm(value: string): string {
  return normalizeText(value).toLocaleLowerCase();
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function hashIp(ip: string | undefined, salt: string): string | undefined {
  if (!ip) {
    return undefined;
  }
  return sha256(`${salt}:${ip}`);
}

export function randomOpaqueId(bytes = 16): string {
  return randomBytes(bytes).toString('base64url');
}

export function sanitizeMetadata(value: unknown): unknown {
  if (value == null) {
    return undefined;
  }
  const json = JSON.stringify(value);
  if (json.length > 8192) {
    throw new Error('Metadata payload is too large');
  }
  return JSON.parse(json) as unknown;
}
