import type { Prisma, PrismaClient, User } from '../generated/prisma/client.js';
import type pino from 'pino';
import type { Env } from '../config/env.js';
import type { EmailSender } from '../infrastructure/emailSender.js';
import type { OtpService } from '../infrastructure/otpService.js';
import type { PasswordService } from '../infrastructure/passwordService.js';
import type { RegistrationRateLimiter } from '../infrastructure/registrationRateLimiter.js';
import type { TokenService } from '../infrastructure/tokenService.js';
import { ensureBaseRbac } from './rbac.js';
import {
  AppError,
  conflict,
  forbidden,
  tooManyRequests,
  unauthorized,
  unprocessable
} from '../shared/errors.js';
import { hashIp, normalizeEmail, sha256 } from '../shared/normalize.js';
import { publicUser } from './serializers.js';
import { addSeconds } from '../shared/time.js';

type Db = PrismaClient | Prisma.TransactionClient;
const registrationOtpMessage =
  'If the address can be registered, a verification code has been sent.';
const invalidOtpError = () =>
  new AppError(
    400,
    'OTP_INVALID_OR_EXPIRED',
    'The verification code is invalid, expired, or no longer available.'
  );

export interface AuthSessionInput {
  userAgent?: string;
  ip?: string;
}

export interface AuthResult {
  user: ReturnType<typeof publicUser> & { permissions: string[] };
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export interface RegistrationOtpResult {
  message: string;
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

interface LockedPendingRegistration {
  id: string;
  normalizedEmail: string;
  email: string;
  fullName: string;
  passwordHash: string;
  otpHash: string;
  expiresAt: Date;
  attemptCount: number;
  maxAttempts: number;
  timezone: string;
}

export class AuthService {
  constructor(
    private readonly db: PrismaClient,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly env: Pick<
      Env,
      | 'JWT_REFRESH_SECRET'
      | 'OTP_TTL_SECONDS'
      | 'OTP_RESEND_COOLDOWN_SECONDS'
      | 'OTP_MAX_ATTEMPTS'
      | 'REGISTRATION_EMAIL_VERIFICATION'
    >,
    private readonly otpService: OtpService,
    private readonly emailSender: EmailSender,
    private readonly registrationRateLimiter: RegistrationRateLimiter,
    private readonly logger: pino.Logger
  ) {}

  async register(
    input: { fullName: string; email: string; password: string; timezone?: string },
    session: AuthSessionInput
  ): Promise<RegistrationOtpResult | AuthResult> {
    const normalizedEmail = normalizeEmail(input.email);
    this.assertRegistrationRateLimit(normalizedEmail, session.ip);
    const existing = await this.db.user.findUnique({ where: { normalizedEmail } });
    if (existing) {
      if (!this.env.REGISTRATION_EMAIL_VERIFICATION) {
        throw conflict('EMAIL_ALREADY_REGISTERED', 'An account with this email already exists');
      }
      this.logger.info(
        { emailHash: sha256(normalizedEmail) },
        'Registration requested for existing account'
      );
      return this.registrationOtpResponse();
    }
    const fullName = input.fullName.trim();
    const passwordHash = await this.passwordService.hash(input.password);
    if (!this.env.REGISTRATION_EMAIL_VERIFICATION) {
      return this.db.$transaction(async (tx) => {
        await ensureBaseRbac(tx);
        const user = await tx.user.create({
          data: {
            fullName,
            email: input.email.trim(),
            normalizedEmail,
            passwordHash,
            timezone: input.timezone ?? 'UTC'
          }
        });
        await this.assignRole(tx, user.id, 'USER');
        return this.createTokenPair(tx, user, session);
      });
    }
    const code = this.otpService.generate();
    const otpHash = this.otpService.hash(code);
    const now = new Date();
    const pending = await this.db.$transaction(async (tx) => {
      await tx.pendingRegistration.updateMany({
        where: { normalizedEmail, purpose: 'REGISTER', status: 'PENDING' },
        data: { status: 'SUPERSEDED' }
      });
      return tx.pendingRegistration.create({
        data: {
          fullName,
          email: input.email.trim(),
          normalizedEmail,
          passwordHash,
          otpHash,
          expiresAt: addSeconds(now, this.env.OTP_TTL_SECONDS),
          maxAttempts: this.env.OTP_MAX_ATTEMPTS,
          lastSentAt: now,
          timezone: input.timezone ?? 'UTC'
        }
      });
    });
    await this.sendRegistrationOtp(
      {
        normalizedEmail,
        to: input.email.trim(),
        fullName,
        code
      },
      pending.id
    );
    return this.registrationOtpResponse();
  }

  async resendRegistrationOtp(
    input: { email: string },
    session: AuthSessionInput
  ): Promise<RegistrationOtpResult> {
    const normalizedEmail = normalizeEmail(input.email);
    this.assertRegistrationRateLimit(normalizedEmail, session.ip);
    const existing = await this.db.user.findUnique({ where: { normalizedEmail } });
    if (existing) {
      return this.registrationOtpResponse();
    }
    const pending = await this.db.pendingRegistration.findFirst({
      where: {
        normalizedEmail,
        purpose: 'REGISTER',
        status: 'PENDING',
        consumedAt: null,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: 'desc' }
    });
    if (!pending) {
      return this.registrationOtpResponse();
    }
    const retryAfterSeconds = Math.ceil(
      (pending.lastSentAt.getTime() + this.env.OTP_RESEND_COOLDOWN_SECONDS * 1000 - Date.now()) /
        1000
    );
    if (retryAfterSeconds > 0) {
      throw tooManyRequests('Verification code was sent recently', { retryAfterSeconds });
    }

    const code = this.otpService.generate();
    const otpHash = this.otpService.hash(code);
    const now = new Date();
    const nextPending = await this.db.$transaction(async (tx) => {
      await tx.pendingRegistration.updateMany({
        where: { normalizedEmail, purpose: 'REGISTER', status: 'PENDING' },
        data: { status: 'SUPERSEDED' }
      });
      return tx.pendingRegistration.create({
        data: {
          fullName: pending.fullName,
          email: pending.email,
          normalizedEmail,
          passwordHash: pending.passwordHash,
          otpHash,
          expiresAt: addSeconds(now, this.env.OTP_TTL_SECONDS),
          maxAttempts: this.env.OTP_MAX_ATTEMPTS,
          lastSentAt: now,
          timezone: pending.timezone
        }
      });
    });
    await this.sendRegistrationOtp(
      {
        normalizedEmail,
        to: pending.email,
        fullName: pending.fullName,
        code
      },
      nextPending.id
    );
    return this.registrationOtpResponse();
  }

  async verifyRegistrationOtp(
    input: { email: string; code: string },
    session: AuthSessionInput
  ): Promise<AuthResult> {
    const normalizedEmail = normalizeEmail(input.email);
    return this.db.$transaction(async (tx) => {
      const [pending] = await tx.$queryRaw<LockedPendingRegistration[]>`
        SELECT
          "id",
          "normalizedEmail",
          "email",
          "fullName",
          "passwordHash",
          "otpHash",
          "expiresAt",
          "attemptCount",
          "maxAttempts",
          "timezone"
        FROM "pending_registrations"
        WHERE "normalizedEmail" = ${normalizedEmail}
          AND "purpose" = 'REGISTER'
          AND "status" = 'PENDING'
          AND "consumedAt" IS NULL
        ORDER BY "createdAt" DESC
        LIMIT 1
        FOR UPDATE
      `;
      if (!pending || pending.expiresAt <= new Date()) {
        throw invalidOtpError();
      }

      if (!this.otpService.verify(pending.otpHash, input.code)) {
        const nextAttemptCount = pending.attemptCount + 1;
        await tx.pendingRegistration.update({
          where: { id: pending.id },
          data: {
            attemptCount: nextAttemptCount,
            status: nextAttemptCount >= pending.maxAttempts ? 'LOCKED' : 'PENDING'
          }
        });
        throw invalidOtpError();
      }

      const existing = await tx.user.findUnique({ where: { normalizedEmail } });
      if (existing) {
        await tx.pendingRegistration.update({
          where: { id: pending.id },
          data: { status: 'SUPERSEDED' }
        });
        throw invalidOtpError();
      }

      await ensureBaseRbac(tx);
      const consumedAt = new Date();
      await tx.pendingRegistration.update({
        where: { id: pending.id },
        data: { status: 'CONSUMED', consumedAt }
      });
      const user = await tx.user.create({
        data: {
          fullName: pending.fullName,
          email: pending.email,
          normalizedEmail,
          passwordHash: pending.passwordHash,
          timezone: pending.timezone
        }
      });
      await this.assignRole(tx, user.id, 'USER');
      return this.createTokenPair(tx, user, session);
    });
  }

  async login(
    input: { email: string; password: string },
    session: AuthSessionInput
  ): Promise<AuthResult> {
    const normalizedEmail = normalizeEmail(input.email);
    const user = await this.db.user.findUnique({ where: { normalizedEmail } });
    if (!user) {
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    const validPassword = await this.passwordService.verify(user.passwordHash, input.password);
    if (!validPassword) {
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    if (user.status === 'BLOCKED') {
      throw forbidden('User is blocked', 'ACCOUNT_BLOCKED');
    }
    if (user.status !== 'ACTIVE') {
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    return this.db.$transaction((tx) => this.createTokenPair(tx, user, session));
  }

  async refresh(refreshToken: string | undefined, session: AuthSessionInput): Promise<AuthResult> {
    if (!refreshToken) {
      throw unauthorized('Refresh token is required', 'REFRESH_TOKEN_REQUIRED');
    }
    let claims: Awaited<ReturnType<TokenService['verifyRefreshToken']>>;
    try {
      claims = await this.tokenService.verifyRefreshToken(refreshToken);
    } catch {
      throw unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
    }

    const tokenHash = sha256(refreshToken);
    return this.db.$transaction(async (tx) => {
      const stored = await tx.refreshSession.findUnique({
        where: { tokenHash },
        include: { user: true }
      });
      if (!stored) {
        await tx.refreshSession.updateMany({
          where: { familyId: claims.familyId, revokedAt: null },
          data: { revokedAt: new Date() }
        });
        throw unauthorized('Refresh token was reused', 'REFRESH_TOKEN_REUSED');
      }
      if (stored.revokedAt || stored.expiresAt <= new Date()) {
        await tx.refreshSession.updateMany({
          where: { familyId: stored.familyId, revokedAt: null },
          data: { revokedAt: new Date() }
        });
        throw unauthorized('Refresh token was reused', 'REFRESH_TOKEN_REUSED');
      }
      if (stored.user.status === 'BLOCKED') {
        throw forbidden('User is blocked', 'ACCOUNT_BLOCKED');
      }
      if (stored.user.status !== 'ACTIVE') {
        throw unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
      }

      const refresh = await this.tokenService.signRefreshToken(
        stored.userId,
        stored.familyId as `${string}-${string}-${string}-${string}-${string}`
      );
      const access = await this.tokenService.signAccessToken(stored.userId);
      const created = await tx.refreshSession.create({
        data: {
          userId: stored.userId,
          tokenHash: sha256(refresh.token),
          familyId: stored.familyId,
          expiresAt: refresh.expiresAt,
          userAgent: session.userAgent,
          ipHash: hashIp(session.ip, this.env.JWT_REFRESH_SECRET)
        }
      });
      await tx.refreshSession.update({
        where: { id: stored.id },
        data: { revokedAt: new Date(), replacedById: created.id }
      });
      return {
        user: await this.publicUserWithPermissions(tx, stored.user),
        accessToken: access.token,
        accessTokenExpiresAt: access.expiresAt,
        refreshToken: refresh.token,
        refreshTokenExpiresAt: refresh.expiresAt
      };
    });
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    await this.db.refreshSession.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.db.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }

  async me(userId: string) {
    const user = await this.db.user.findFirst({ where: { id: userId, status: 'ACTIVE' } });
    if (!user) {
      throw unauthorized();
    }
    return this.publicUserWithPermissions(this.db, user);
  }

  private async assignRole(db: Db, userId: string, roleCode: string): Promise<void> {
    const role = await db.role.findUnique({ where: { code: roleCode } });
    if (!role) {
      throw unprocessable('ROLE_NOT_FOUND', `Seed role ${roleCode} does not exist`);
    }
    await db.userRole.create({ data: { userId, roleId: role.id } });
  }

  private assertRegistrationRateLimit(normalizedEmail: string, ip: string | undefined): void {
    const result = this.registrationRateLimiter.consume(normalizedEmail, ip);
    if (!result.allowed) {
      throw tooManyRequests('Too many registration attempts', {
        retryAfterSeconds: result.retryAfterSeconds
      });
    }
  }

  private async sendRegistrationOtp(
    input: {
      normalizedEmail: string;
      to: string;
      fullName: string;
      code: string;
    },
    pendingRegistrationId: string
  ): Promise<void> {
    try {
      await this.emailSender.sendRegistrationOtp({
        to: input.to,
        fullName: input.fullName,
        code: input.code,
        expiresInSeconds: this.env.OTP_TTL_SECONDS
      });
    } catch (error) {
      await this.db.pendingRegistration.updateMany({
        where: { id: pendingRegistrationId, status: 'PENDING' },
        data: { status: 'SUPERSEDED' }
      });
      this.logger.warn(
        {
          emailHash: sha256(input.normalizedEmail),
          errorName: errorName(error),
          errorCode: errorCode(error)
        },
        'Registration OTP email delivery failed'
      );
      throw new AppError(500, 'EMAIL_DELIVERY_FAILED', 'Could not send verification email');
    }
  }

  private registrationOtpResponse(): RegistrationOtpResult {
    return {
      message: registrationOtpMessage,
      expiresInSeconds: this.env.OTP_TTL_SECONDS,
      resendAvailableInSeconds: this.env.OTP_RESEND_COOLDOWN_SECONDS
    };
  }

  private async createTokenPair(
    db: Db,
    user: User,
    session: AuthSessionInput
  ): Promise<AuthResult> {
    const access = await this.tokenService.signAccessToken(user.id);
    const refresh = await this.tokenService.signRefreshToken(user.id);
    await db.refreshSession.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refresh.token),
        familyId: refresh.familyId,
        expiresAt: refresh.expiresAt,
        userAgent: session.userAgent,
        ipHash: hashIp(session.ip, this.env.JWT_REFRESH_SECRET)
      }
    });
    return {
      user: await this.publicUserWithPermissions(db, user),
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken: refresh.token,
      refreshTokenExpiresAt: refresh.expiresAt
    };
  }

  private async publicUserWithPermissions(
    db: Db,
    user: User
  ): Promise<ReturnType<typeof publicUser> & { permissions: string[] }> {
    const roles = await db.userRole.findMany({
      where: { userId: user.id },
      include: { role: { include: { permissions: { include: { permission: true } } } } }
    });
    const permissions = [
      ...new Set(
        roles.flatMap((userRole) =>
          userRole.role.permissions.map((rolePermission) => rolePermission.permission.code)
        )
      )
    ].sort();
    return { ...publicUser(user), permissions };
  }
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}

function errorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return undefined;
  }
  return String(error.code);
}
