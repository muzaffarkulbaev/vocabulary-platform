import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/presentation/app.js';
import { createLogger } from '../../src/infrastructure/logger.js';
import { createPrisma } from '../../src/infrastructure/prisma.js';
import type { Env } from '../../src/config/env.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { EmailSender, RegistrationOtpEmail } from '../../src/infrastructure/emailSender.js';
import { OtpService } from '../../src/infrastructure/otpService.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const describeIfDb = testDatabaseUrl ? describe : describe.skip;

describeIfDb('registration OTP flow', () => {
  let db: PrismaClient;

  beforeAll(async () => {
    db = createPrisma(testDatabaseUrl as string);
    await db.$connect();
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it('stores only hashes, sends one email and creates the account only after valid OTP', async () => {
    const email = uniqueEmail('hashes');
    const sender = new CaptureEmailSender();
    const app = testApp(db, sender);

    const start = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Alex Ivanov', email, password: 'StrongPass123!' })
      .expect(202);

    expect(start.body.data).toEqual({
      message: 'If the address can be registered, a verification code has been sent.',
      expiresInSeconds: 600,
      resendAvailableInSeconds: 60
    });
    expect(JSON.stringify(start.body)).not.toContain(sender.latestCode(email));
    expect(sender.sent).toHaveLength(1);

    const pending = await db.pendingRegistration.findFirstOrThrow({
      where: { normalizedEmail: email }
    });
    expect(pending.passwordHash).not.toBe('StrongPass123!');
    expect(pending.otpHash).not.toBe(sender.latestCode(email));
    expect(await db.user.findUnique({ where: { normalizedEmail: email } })).toBeNull();

    const verified = await request(app)
      .post('/api/v1/auth/register/verify')
      .send({ email, code: sender.latestCode(email) })
      .expect(201);

    expect(verified.body.data.accessToken).toEqual(expect.any(String));
    expect(verified.body.data.user.email).toBe(email);
    expect(verified.body.data.user.status).toBe('ACTIVE');
    expect(await db.user.count({ where: { normalizedEmail: email } })).toBe(1);

    await request(app)
      .post('/api/v1/auth/register/verify')
      .send({ email, code: sender.latestCode(email) })
      .expect(400);
    expect(await db.user.count({ where: { normalizedEmail: email } })).toBe(1);
  });

  it('creates and authenticates an account immediately when email verification is disabled', async () => {
    const email = uniqueEmail('direct');
    const sender = new CaptureEmailSender();
    const app = testApp(db, sender, { REGISTRATION_EMAIL_VERIFICATION: false });

    const registered = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Direct User', email, password: 'StrongPass123!' })
      .expect(201);

    expect(registered.body.data.accessToken).toEqual(expect.any(String));
    expect(registered.body.data.user.email).toBe(email);
    expect(registered.headers['set-cookie']).toBeDefined();
    expect(sender.sent).toHaveLength(0);
    expect(await db.pendingRegistration.count({ where: { normalizedEmail: email } })).toBe(0);
    expect(await db.user.count({ where: { normalizedEmail: email } })).toBe(1);

    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Direct User', email, password: 'StrongPass123!' })
      .expect(409);
  });

  it('rejects expired and locked OTPs', async () => {
    const expiredEmail = uniqueEmail('expired');
    const expiredSender = new CaptureEmailSender();
    const expiredApp = testApp(db, expiredSender);
    await request(expiredApp)
      .post('/api/v1/auth/register')
      .send({ name: 'Expired User', email: expiredEmail, password: 'StrongPass123!' })
      .expect(202);
    await db.pendingRegistration.updateMany({
      where: { normalizedEmail: expiredEmail, status: 'PENDING' },
      data: { expiresAt: new Date(Date.now() - 1000) }
    });
    await request(expiredApp)
      .post('/api/v1/auth/register/verify')
      .send({ email: expiredEmail, code: expiredSender.latestCode(expiredEmail) })
      .expect(400);

    const lockedEmail = uniqueEmail('locked');
    const lockedSender = new CaptureEmailSender();
    const lockedApp = testApp(db, lockedSender);
    await request(lockedApp)
      .post('/api/v1/auth/register')
      .send({ name: 'Locked User', email: lockedEmail, password: 'StrongPass123!' })
      .expect(202);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(lockedApp)
        .post('/api/v1/auth/register/verify')
        .send({ email: lockedEmail, code: '000000' })
        .expect(400);
    }
    const locked = await db.pendingRegistration.findFirstOrThrow({
      where: { normalizedEmail: lockedEmail },
      orderBy: { createdAt: 'desc' }
    });
    expect(locked.status).toBe('LOCKED');
    await request(lockedApp)
      .post('/api/v1/auth/register/verify')
      .send({ email: lockedEmail, code: lockedSender.latestCode(lockedEmail) })
      .expect(400);
    expect(await db.user.count({ where: { normalizedEmail: lockedEmail } })).toBe(0);
  });

  it('rate-limits resend cooldown and supersedes the earlier code', async () => {
    const email = uniqueEmail('resend');
    const sender = new CaptureEmailSender();
    const otpService = new FixedOtpService(['111111', '222222']);
    const app = testApp(db, sender, { OTP_RESEND_COOLDOWN_SECONDS: 1 }, otpService);
    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Resend User', email, password: 'StrongPass123!' })
      .expect(202);
    const firstCode = sender.latestCode(email);

    const cooldown = await request(app)
      .post('/api/v1/auth/register/resend-otp')
      .send({ email })
      .expect(429);
    expect(cooldown.headers['retry-after']).toBeDefined();

    await new Promise((resolve) => setTimeout(resolve, 1100));
    await request(app).post('/api/v1/auth/register/resend-otp').send({ email }).expect(202);
    const secondCode = sender.latestCode(email);
    expect(secondCode).not.toBe(firstCode);

    await request(app)
      .post('/api/v1/auth/register/verify')
      .send({ email, code: firstCode })
      .expect(400);
    await request(app)
      .post('/api/v1/auth/register/verify')
      .send({ email, code: secondCode })
      .expect(201);
  });

  it('does not send for verified emails and does not leave usable OTPs after mail failure', async () => {
    const email = uniqueEmail('verified');
    const sender = new CaptureEmailSender();
    const app = testApp(db, sender);
    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Verified User', email, password: 'StrongPass123!' })
      .expect(202);
    await request(app)
      .post('/api/v1/auth/register/verify')
      .send({ email, code: sender.latestCode(email) })
      .expect(201);

    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Verified User', email, password: 'StrongPass123!' })
      .expect(202);
    expect(sender.sent).toHaveLength(1);

    const failedEmail = uniqueEmail('failed-mail');
    const failedApp = testApp(db, new FailingEmailSender());
    await request(failedApp)
      .post('/api/v1/auth/register')
      .send({ name: 'Failed Mail', email: failedEmail, password: 'StrongPass123!' })
      .expect(500);
    expect(
      await db.pendingRegistration.count({
        where: { normalizedEmail: failedEmail, status: 'PENDING' }
      })
    ).toBe(0);
    expect(await db.user.count({ where: { normalizedEmail: failedEmail } })).toBe(0);
  });

  it('allows exactly one account when OTP verification requests race', async () => {
    const email = uniqueEmail('race');
    const sender = new CaptureEmailSender();
    const app = testApp(db, sender);
    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Race User', email, password: 'StrongPass123!' })
      .expect(202);
    const code = sender.latestCode(email);

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post('/api/v1/auth/register/verify').send({ email, code })
      )
    );

    expect(results.filter((result) => result.status === 201)).toHaveLength(1);
    expect(results.filter((result) => result.status === 400)).toHaveLength(4);
    expect(await db.user.count({ where: { normalizedEmail: email } })).toBe(1);
  });
});

class CaptureEmailSender implements EmailSender {
  readonly sent: RegistrationOtpEmail[] = [];

  async sendRegistrationOtp(email: RegistrationOtpEmail): Promise<void> {
    this.sent.push(email);
  }

  latestCode(email: string): string {
    const sent = this.sent.findLast((message) => message.to.toLowerCase() === email.toLowerCase());
    if (!sent) {
      throw new Error(`No OTP sent to ${email}`);
    }
    return sent.code;
  }
}

class FailingEmailSender implements EmailSender {
  async sendRegistrationOtp(_email: RegistrationOtpEmail): Promise<void> {
    throw new Error('SMTP unavailable');
  }
}

function testApp(
  db: PrismaClient,
  emailSender: EmailSender,
  overrides: Partial<Env> = {},
  otpService?: OtpService
): Express {
  const env = testEnv(testDatabaseUrl as string, overrides);
  return createApp({ env, db, logger: createLogger(env), emailSender, otpService });
}

function testEnv(databaseUrl: string, overrides: Partial<Env> = {}): Env {
  return {
    NODE_ENV: 'test',
    PORT: 3000,
    DATABASE_URL: databaseUrl,
    TEST_DATABASE_URL: databaseUrl,
    JWT_ACCESS_SECRET: 'test-access-secret-with-at-least-32-chars',
    JWT_REFRESH_SECRET: 'test-refresh-secret-with-at-least-32-chars',
    JWT_ISSUER: 'vocabulary-platform-api',
    JWT_AUDIENCE: 'vocabulary-platform-client',
    JWT_ACCESS_TTL: '15m',
    JWT_REFRESH_TTL: '30d',
    CORS_ORIGINS: ['http://localhost:5173'],
    COOKIE_SECURE: false,
    COOKIE_DOMAIN: undefined,
    ADMIN_EMAIL: undefined,
    ADMIN_PASSWORD: undefined,
    ADMIN_FULL_NAME: undefined,
    EMAIL_PROVIDER: undefined,
    RESEND_API_KEY: undefined,
    SENDGRID_API_KEY: undefined,
    EMAIL_FROM_ADDRESS: undefined,
    GMAIL_USER: undefined,
    GMAIL_APP_PASSWORD: undefined,
    EMAIL_FROM_NAME: 'Vocabulary Platform',
    OTP_PEPPER: 'test-otp-pepper-with-at-least-32-characters',
    REGISTRATION_EMAIL_VERIFICATION: true,
    OTP_TTL_SECONDS: 600,
    OTP_RESEND_COOLDOWN_SECONDS: 60,
    OTP_MAX_ATTEMPTS: 5,
    LOG_LEVEL: 'silent',
    JWT_ACCESS_TTL_SECONDS: 900,
    JWT_REFRESH_TTL_SECONDS: 2_592_000,
    ...overrides
  };
}

function uniqueEmail(prefix: string): string {
  return `${prefix}.${Date.now()}.${Math.random().toString(16).slice(2)}@example.com`;
}

class FixedOtpService extends OtpService {
  constructor(private readonly codes: string[]) {
    super('test-otp-pepper-with-at-least-32-characters');
  }

  override generate(): string {
    const code = this.codes.shift();
    if (!code) {
      throw new Error('No fixed OTP code available');
    }
    return code;
  }
}
