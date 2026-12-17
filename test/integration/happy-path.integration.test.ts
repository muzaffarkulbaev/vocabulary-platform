import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/presentation/app.js';
import { createLogger } from '../../src/infrastructure/logger.js';
import { createPrisma } from '../../src/infrastructure/prisma.js';
import { ensureBaseRbac } from '../../src/application/rbac.js';
import type { Env } from '../../src/config/env.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { EmailSender, RegistrationOtpEmail } from '../../src/infrastructure/emailSender.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const describeIfDb = testDatabaseUrl ? describe : describe.skip;

describeIfDb('full vocabulary happy path', () => {
  let app: Express;
  let db: PrismaClient;
  let emailSender: CaptureEmailSender;

  beforeAll(async () => {
    db = createPrisma(testDatabaseUrl as string);
    await db.$connect();
    await seedIntegrationBasics(db);
    const env = testEnv(testDatabaseUrl as string);
    emailSender = new CaptureEmailSender();
    app = createApp({ env, db, logger: createLogger(env), emailSender });
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it('registers users, isolates workspaces, trains four games and returns statistics', async () => {
    const first = await register(app, emailSender, 'first.integration@example.com');
    const second = await register(app, emailSender, 'second.integration@example.com');

    const workspaceResponse = await request(app)
      .post('/api/v1/workspaces')
      .set('Authorization', `Bearer ${first.accessToken}`)
      .send({ learningLanguageCode: 'en', baseLanguageCode: 'ru', name: 'English -> Russian' })
      .expect(201);
    const workspaceId = workspaceResponse.body.data.id as string;

    for (let index = 0; index < 10; index += 1) {
      await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/words`)
        .set('Authorization', `Bearer ${first.accessToken}`)
        .send({
          term: `integration-word-${index}`,
          targetDefinition: `definition ${index}`,
          baseMeaning: `значение ${index}`
        })
        .expect(201);
    }

    await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/words?limit=10&offset=0`)
      .set('Authorization', `Bearer ${first.accessToken}`)
      .expect(200)
      .expect((response) => {
        expect(response.body.data).toHaveLength(10);
        expect(response.body.meta.limit).toBe(10);
      });

    const sessionResponse = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/training-sessions`)
      .set('Authorization', `Bearer ${first.accessToken}`)
      .send({ count: 10, source: 'USER', topicIds: [] })
      .expect(201);
    const sessionId = sessionResponse.body.data.id as string;

    for (const gameType of ['FLASHCARDS', 'MEMORY', 'QUIZ', 'MATCHING']) {
      const roundResponse = await request(app)
        .post(
          `/api/v1/workspaces/${workspaceId}/training-sessions/${sessionId}/games/${gameType}/start`
        )
        .set('Authorization', `Bearer ${first.accessToken}`)
        .send({})
        .expect(201);
      await request(app)
        .post(
          `/api/v1/workspaces/${workspaceId}/game-rounds/${roundResponse.body.data.id}/complete`
        )
        .set('Authorization', `Bearer ${first.accessToken}`)
        .send({})
        .expect(200);
    }

    await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/statistics/overview`)
      .set('Authorization', `Bearer ${first.accessToken}`)
      .expect(200)
      .expect((response) => {
        expect(response.body.data.personalWordsTotal).toBeGreaterThanOrEqual(10);
      });

    await request(app)
      .get(`/api/v1/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${second.accessToken}`)
      .expect(404);
  });
});

async function register(
  app: Express,
  emailSender: CaptureEmailSender,
  email: string
): Promise<{ accessToken: string }> {
  await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Integration User', email, password: 'StrongPass123!' })
    .expect(202);
  const response = await request(app)
    .post('/api/v1/auth/register/verify')
    .send({ email, code: emailSender.latestCode(email) })
    .expect(201);
  return { accessToken: response.body.data.accessToken as string };
}

class CaptureEmailSender implements EmailSender {
  private readonly sent = new Map<string, RegistrationOtpEmail>();

  async sendRegistrationOtp(email: RegistrationOtpEmail): Promise<void> {
    this.sent.set(email.to.toLowerCase(), email);
  }

  latestCode(email: string): string {
    const sent = this.sent.get(email.toLowerCase());
    if (!sent) {
      throw new Error(`No OTP sent to ${email}`);
    }
    return sent.code;
  }
}

async function seedIntegrationBasics(db: PrismaClient): Promise<void> {
  await ensureBaseRbac(db);
  for (const language of [
    { code: 'en', englishName: 'English', nativeName: 'English', script: 'Latn' },
    { code: 'ru', englishName: 'Russian', nativeName: 'Русский', script: 'Cyrl' }
  ]) {
    await db.language.upsert({
      where: { code: language.code },
      update: language,
      create: language
    });
  }
  await db.topic.upsert({
    where: { code: 'integration' },
    update: { title: 'Integration', active: true, sortOrder: 100 },
    create: { code: 'integration', title: 'Integration', sortOrder: 100 }
  });
}

function testEnv(databaseUrl: string): Env {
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
    JWT_REFRESH_TTL_SECONDS: 2_592_000
  };
}
