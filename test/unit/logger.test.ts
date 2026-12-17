import { describe, expect, it } from 'vitest';
import type pino from 'pino';
import { createLogger } from '../../src/infrastructure/logger.js';

describe('logger redaction', () => {
  it('redacts registration secrets when they are logged accidentally', () => {
    const lines: string[] = [];
    const destination: pino.DestinationStream = {
      write(line) {
        lines.push(line);
      }
    };
    const logger = createLogger({ NODE_ENV: 'test', LOG_LEVEL: 'info' }, destination);

    logger.info(
      {
        password: 'StrongPass123!',
        code: '123456',
        otpHash: 'otp-hash',
        passwordHash: 'password-hash',
        GMAIL_APP_PASSWORD: 'gmail-app-password'
      },
      'redaction test'
    );

    const output = lines.join('\n');
    expect(output).not.toContain('StrongPass123!');
    expect(output).not.toContain('123456');
    expect(output).not.toContain('otp-hash');
    expect(output).not.toContain('password-hash');
    expect(output).not.toContain('gmail-app-password');
    expect(output).toContain('[REDACTED]');
  });
});
