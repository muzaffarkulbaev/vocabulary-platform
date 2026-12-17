import { describe, expect, it, vi } from 'vitest';
import { ResendEmailSender, SendGridEmailSender } from '../../src/infrastructure/emailSender.js';

describe('ResendEmailSender', () => {
  it('sends an OTP through the HTTPS API without exposing it in the URL', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ id: 'email-id' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );
    const sender = new ResendEmailSender(
      {
        RESEND_API_KEY: 're_test_secret',
        EMAIL_FROM_ADDRESS: 'verify@example.com',
        EMAIL_FROM_NAME: 'Vocabulary Platform'
      },
      fetchMock
    );

    await sender.sendRegistrationOtp({
      to: 'learner@example.com',
      fullName: 'Learner',
      code: '123456',
      expiresInSeconds: 600
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer re_test_secret' });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      from: 'Vocabulary Platform <verify@example.com>',
      to: ['learner@example.com']
    });
    expect(String(init?.body)).toContain('123456');
  });

  it('fails when Resend rejects the request', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 403 }));
    const sender = new ResendEmailSender(
      {
        RESEND_API_KEY: 're_test_secret',
        EMAIL_FROM_ADDRESS: 'verify@example.com',
        EMAIL_FROM_NAME: 'Vocabulary Platform'
      },
      fetchMock
    );

    await expect(
      sender.sendRegistrationOtp({
        to: 'learner@example.com',
        fullName: 'Learner',
        code: '123456',
        expiresInSeconds: 600
      })
    ).rejects.toMatchObject({ code: 'RESEND_HTTP_403' });
  });
});

describe('SendGridEmailSender', () => {
  it('sends an OTP through the HTTPS API with a verified single sender', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 202 }));
    const sender = new SendGridEmailSender(
      {
        SENDGRID_API_KEY: 'SG.test-secret',
        EMAIL_FROM_ADDRESS: 'verified-sender@gmail.com',
        EMAIL_FROM_NAME: 'Vocabulary Platform'
      },
      fetchMock
    );

    await sender.sendRegistrationOtp({
      to: 'learner@example.com',
      fullName: 'Learner',
      code: '654321',
      expiresInSeconds: 600
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.sendgrid.com/v3/mail/send');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer SG.test-secret' });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      from: { email: 'verified-sender@gmail.com', name: 'Vocabulary Platform' },
      personalizations: [{ to: [{ email: 'learner@example.com' }] }]
    });
    expect(String(init?.body)).toContain('654321');
  });
});
