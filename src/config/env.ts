import 'dotenv/config';
import { z } from 'zod';
import { parseTtlSeconds } from '../shared/time.js';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z.string().url(),
    TEST_DATABASE_URL: z.string().optional(),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ISSUER: z.string().min(1).default('vocabulary-platform-api'),
    JWT_AUDIENCE: z.string().min(1).default('vocabulary-platform-client'),
    JWT_ACCESS_TTL: z.string().default('15m'),
    JWT_REFRESH_TTL: z.string().default('30d'),
    CORS_ORIGINS: z.string().default('http://localhost:5173'),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    COOKIE_DOMAIN: z
      .string()
      .optional()
      .transform((value) => (value ? value : undefined)),
    ADMIN_EMAIL: z.string().email().optional(),
    ADMIN_PASSWORD: z.string().optional(),
    ADMIN_FULL_NAME: z.string().optional(),
    EMAIL_PROVIDER: z.enum(['resend', 'sendgrid', 'gmail']).optional(),
    RESEND_API_KEY: z.string().optional(),
    SENDGRID_API_KEY: z.string().optional(),
    EMAIL_FROM_ADDRESS: z.string().email().optional(),
    GMAIL_USER: z.string().optional(),
    GMAIL_APP_PASSWORD: z.string().optional(),
    EMAIL_FROM_NAME: z.string().trim().min(1).default('Vocabulary Platform'),
    OTP_PEPPER: z.string().optional(),
    REGISTRATION_EMAIL_VERIFICATION: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(600),
    OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().min(10).max(900).default(60),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(20).default(5),
    LOG_LEVEL: z
      .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'])
      .default('info')
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'test') {
      const requiredKeys: Array<keyof typeof env> = ['OTP_PEPPER'];
      if (env.REGISTRATION_EMAIL_VERIFICATION) {
        const emailProvider =
          env.EMAIL_PROVIDER ??
          (env.RESEND_API_KEY ? 'resend' : env.SENDGRID_API_KEY ? 'sendgrid' : 'gmail');
        requiredKeys.push(
          ...(emailProvider === 'resend'
            ? (['RESEND_API_KEY', 'EMAIL_FROM_ADDRESS'] as const)
            : emailProvider === 'sendgrid'
              ? (['SENDGRID_API_KEY', 'EMAIL_FROM_ADDRESS'] as const)
              : (['GMAIL_USER', 'GMAIL_APP_PASSWORD'] as const))
        );
      }
      for (const key of requiredKeys) {
        if (!env[key]) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `${key} is required outside test`
          });
        }
      }
      if (env.OTP_PEPPER && env.OTP_PEPPER.length < 32) {
        ctx.addIssue({
          code: 'custom',
          path: ['OTP_PEPPER'],
          message: 'OTP_PEPPER must be at least 32 characters'
        });
      }
    }
    if (env.NODE_ENV === 'production') {
      for (const [key, value] of [
        ['JWT_ACCESS_SECRET', env.JWT_ACCESS_SECRET],
        ['JWT_REFRESH_SECRET', env.JWT_REFRESH_SECRET],
        ['OTP_PEPPER', env.OTP_PEPPER ?? '']
      ] as const) {
        if (value.startsWith('replace-with') || value.includes('change-me')) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `${key} must be a strong production secret`
          });
        }
      }
    }
    try {
      parseTtlSeconds(env.JWT_ACCESS_TTL);
      parseTtlSeconds(env.JWT_REFRESH_TTL);
    } catch (error) {
      ctx.addIssue({
        code: 'custom',
        message: error instanceof Error ? error.message : 'Invalid TTL'
      });
    }
  });

export type Env = ReturnType<typeof loadEnv>;

export function loadEnv() {
  const parsed = envSchema.parse(process.env);
  const corsOrigins = parsed.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (corsOrigins.includes('*')) {
    throw new Error('CORS_ORIGINS cannot contain * because credentials are enabled');
  }
  return {
    ...parsed,
    OTP_PEPPER: parsed.OTP_PEPPER ?? 'test-otp-pepper-with-at-least-32-characters',
    CORS_ORIGINS: corsOrigins,
    JWT_ACCESS_TTL_SECONDS: parseTtlSeconds(parsed.JWT_ACCESS_TTL),
    JWT_REFRESH_TTL_SECONDS: parseTtlSeconds(parsed.JWT_REFRESH_TTL)
  };
}
