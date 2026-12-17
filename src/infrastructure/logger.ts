import pino from 'pino';
import type { Env } from '../config/env.js';

export function createLogger(
  env: Pick<Env, 'LOG_LEVEL' | 'NODE_ENV'>,
  destination?: pino.DestinationStream
) {
  const options = {
    level: env.LOG_LEVEL,
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'password',
        '*.password',
        'code',
        '*.code',
        'otp',
        '*.otp',
        'otpHash',
        '*.otpHash',
        'passwordHash',
        '*.passwordHash',
        'GMAIL_APP_PASSWORD',
        '*.GMAIL_APP_PASSWORD',
        'RESEND_API_KEY',
        '*.RESEND_API_KEY',
        'SENDGRID_API_KEY',
        '*.SENDGRID_API_KEY',
        '*.accessToken',
        '*.refreshToken'
      ],
      censor: '[REDACTED]'
    },
    transport:
      env.NODE_ENV === 'development'
        ? {
            target: 'pino/file',
            options: { destination: 1 }
          }
        : undefined
  };
  return destination ? pino(options, destination) : pino(options);
}
