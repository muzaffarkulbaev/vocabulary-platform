import { randomUUID } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import type { Env } from '../config/env.js';
import { addSeconds } from '../shared/time.js';

export interface AccessClaims {
  sub: string;
  typ: 'access';
}

export interface RefreshClaims {
  sub: string;
  typ: 'refresh';
  jti: string;
  familyId: string;
}

export class TokenService {
  private readonly accessSecret: Uint8Array;
  private readonly refreshSecret: Uint8Array;

  constructor(
    private readonly env: Pick<
      Env,
      | 'JWT_ACCESS_SECRET'
      | 'JWT_REFRESH_SECRET'
      | 'JWT_ISSUER'
      | 'JWT_AUDIENCE'
      | 'JWT_ACCESS_TTL_SECONDS'
      | 'JWT_REFRESH_TTL_SECONDS'
    >
  ) {
    this.accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
    this.refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET);
  }

  async signAccessToken(
    userId: string,
    now = new Date()
  ): Promise<{ token: string; expiresAt: Date }> {
    const expiresAt = addSeconds(now, this.env.JWT_ACCESS_TTL_SECONDS);
    const token = await new SignJWT({ typ: 'access' })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(userId)
      .setIssuer(this.env.JWT_ISSUER)
      .setAudience(this.env.JWT_AUDIENCE)
      .setIssuedAt(Math.floor(now.getTime() / 1000))
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(this.accessSecret);
    return { token, expiresAt };
  }

  async signRefreshToken(
    userId: string,
    familyId = randomUUID(),
    now = new Date()
  ): Promise<{ token: string; expiresAt: Date; jti: string; familyId: string }> {
    const jti = randomUUID();
    const expiresAt = addSeconds(now, this.env.JWT_REFRESH_TTL_SECONDS);
    const token = await new SignJWT({ typ: 'refresh', familyId })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(userId)
      .setJti(jti)
      .setIssuer(this.env.JWT_ISSUER)
      .setAudience(this.env.JWT_AUDIENCE)
      .setIssuedAt(Math.floor(now.getTime() / 1000))
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(this.refreshSecret);
    return { token, expiresAt, jti, familyId };
  }

  async verifyAccessToken(token: string): Promise<AccessClaims> {
    const { payload, protectedHeader } = await jwtVerify(token, this.accessSecret, {
      issuer: this.env.JWT_ISSUER,
      audience: this.env.JWT_AUDIENCE,
      algorithms: ['HS256']
    });
    if (
      protectedHeader.alg !== 'HS256' ||
      payload.typ !== 'access' ||
      typeof payload.sub !== 'string'
    ) {
      throw new Error('Invalid access token');
    }
    return { sub: payload.sub, typ: 'access' };
  }

  async verifyRefreshToken(token: string): Promise<RefreshClaims> {
    const { payload, protectedHeader } = await jwtVerify(token, this.refreshSecret, {
      issuer: this.env.JWT_ISSUER,
      audience: this.env.JWT_AUDIENCE,
      algorithms: ['HS256']
    });
    if (
      protectedHeader.alg !== 'HS256' ||
      payload.typ !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      typeof payload.jti !== 'string' ||
      typeof payload.familyId !== 'string'
    ) {
      throw new Error('Invalid refresh token');
    }
    return { sub: payload.sub, typ: 'refresh', jti: payload.jti, familyId: payload.familyId };
  }
}
