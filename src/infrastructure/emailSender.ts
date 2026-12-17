import nodemailer from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer/index.js';
import type { Env } from '../config/env.js';

export interface RegistrationOtpEmail {
  to: string;
  fullName: string;
  code: string;
  expiresInSeconds: number;
}

export interface EmailSender {
  sendRegistrationOtp(email: RegistrationOtpEmail): Promise<void>;
}

export function createEmailSender(env: Env): EmailSender {
  const provider =
    env.EMAIL_PROVIDER ??
    (env.RESEND_API_KEY ? 'resend' : env.SENDGRID_API_KEY ? 'sendgrid' : 'gmail');
  if (provider === 'resend') return new ResendEmailSender(env);
  if (provider === 'sendgrid') return new SendGridEmailSender(env);
  return new GmailEmailSender(env);
}

export class ResendEmailSender implements EmailSender {
  private readonly from: string;

  constructor(
    private readonly env: Pick<Env, 'RESEND_API_KEY' | 'EMAIL_FROM_ADDRESS' | 'EMAIL_FROM_NAME'>,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly platformName = 'Vocabulary Platform'
  ) {
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM_ADDRESS) {
      throw new Error('RESEND_API_KEY and EMAIL_FROM_ADDRESS are required');
    }
    this.from = `${escapeAddressName(env.EMAIL_FROM_NAME)} <${env.EMAIL_FROM_ADDRESS}>`;
  }

  async sendRegistrationOtp(email: RegistrationOtpEmail): Promise<void> {
    const minutes = Math.ceil(email.expiresInSeconds / 60);
    const response = await this.fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: this.from,
        to: [email.to],
        subject: `${this.platformName} verification code`,
        text: registrationOtpText(email, this.platformName, minutes),
        html: registrationOtpHtml(email, this.platformName, minutes)
      }),
      signal: AbortSignal.timeout(10_000)
    });

    if (!response.ok) {
      throw Object.assign(new Error(`Resend request failed with status ${response.status}`), {
        code: `RESEND_HTTP_${response.status}`
      });
    }
  }
}

export class SendGridEmailSender implements EmailSender {
  constructor(
    private readonly env: Pick<Env, 'SENDGRID_API_KEY' | 'EMAIL_FROM_ADDRESS' | 'EMAIL_FROM_NAME'>,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly platformName = 'Vocabulary Platform'
  ) {
    if (!env.SENDGRID_API_KEY || !env.EMAIL_FROM_ADDRESS) {
      throw new Error('SENDGRID_API_KEY and EMAIL_FROM_ADDRESS are required');
    }
  }

  async sendRegistrationOtp(email: RegistrationOtpEmail): Promise<void> {
    const minutes = Math.ceil(email.expiresInSeconds / 60);
    const response = await this.fetchImpl('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.env.SENDGRID_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        personalizations: [
          { to: [{ email: email.to }], subject: `${this.platformName} verification code` }
        ],
        from: {
          email: this.env.EMAIL_FROM_ADDRESS,
          name: this.env.EMAIL_FROM_NAME
        },
        content: [
          {
            type: 'text/plain',
            value: registrationOtpText(email, this.platformName, minutes)
          },
          {
            type: 'text/html',
            value: registrationOtpHtml(email, this.platformName, minutes)
          }
        ]
      }),
      signal: AbortSignal.timeout(10_000)
    });

    if (!response.ok) {
      throw Object.assign(new Error(`SendGrid request failed with status ${response.status}`), {
        code: `SENDGRID_HTTP_${response.status}`
      });
    }
  }
}

export class GmailEmailSender implements EmailSender {
  private readonly transporter: Mail;
  private readonly from: string;

  constructor(
    env: Pick<Env, 'GMAIL_USER' | 'GMAIL_APP_PASSWORD' | 'EMAIL_FROM_NAME'>,
    private readonly platformName = 'Vocabulary Platform'
  ) {
    if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) {
      throw new Error('GMAIL_USER and GMAIL_APP_PASSWORD are required');
    }
    this.from = `"${escapeAddressName(env.EMAIL_FROM_NAME)}" <${env.GMAIL_USER}>`;
    this.transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: {
        user: env.GMAIL_USER,
        pass: env.GMAIL_APP_PASSWORD
      }
    });
  }

  async sendRegistrationOtp(email: RegistrationOtpEmail): Promise<void> {
    const minutes = Math.ceil(email.expiresInSeconds / 60);
    await this.transporter.sendMail({
      from: this.from,
      to: email.to,
      subject: `${this.platformName} verification code`,
      text: registrationOtpText(email, this.platformName, minutes),
      html: registrationOtpHtml(email, this.platformName, minutes)
    });
  }
}

export class NoopEmailSender implements EmailSender {
  async sendRegistrationOtp(_email: RegistrationOtpEmail): Promise<void> {
    return;
  }
}

function escapeAddressName(value: string): string {
  return value.replace(/["\\]/gu, '');
}

function registrationOtpText(email: RegistrationOtpEmail, platformName: string, minutes: number) {
  return [
    `Hello ${email.fullName},`,
    '',
    `Your ${platformName} verification code is ${email.code}.`,
    `It is valid for ${minutes} minutes.`,
    '',
    'If you did not request this registration, ignore this email.'
  ].join('\n');
}

function registrationOtpHtml(email: RegistrationOtpEmail, platformName: string, minutes: number) {
  return [
    `<p>Hello ${escapeHtml(email.fullName)},</p>`,
    `<p>Your ${escapeHtml(platformName)} verification code is <strong>${email.code}</strong>.</p>`,
    `<p>It is valid for ${minutes} minutes.</p>`,
    '<p>If you did not request this registration, ignore this email.</p>'
  ].join('');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
