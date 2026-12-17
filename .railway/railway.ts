import { defineRailway, postgres, preserve, project, service, volume } from 'railway/iac';

export default defineRailway(() => {
  const Postgres = postgres('Postgres', { region: 'sfo' });
  Postgres.networking = { privateNetworkEndpoint: 'postgres' };
  const postgresVolume = volume('postgres-volume', {
    alerts: { usage: { '100': {}, '80': {}, '95': {} } },
    allowOnlineResize: true,
    region: 'sfo',
    sizeMB: 500
  });
  const web = service('web', {
    healthcheck: '/health/ready',
    healthcheckTimeout: 300,
    replicas: { sfo: 1 },
    env: {
      ADMIN_EMAIL: preserve(),
      ADMIN_FULL_NAME: preserve(),
      ADMIN_PASSWORD: preserve(),
      COOKIE_SECURE: preserve(),
      CORS_ORIGINS: preserve(),
      DATABASE_URL: preserve(),
      EMAIL_FROM_ADDRESS: preserve(),
      EMAIL_FROM_NAME: preserve(),
      EMAIL_PROVIDER: preserve(),
      GMAIL_APP_PASSWORD: preserve(),
      GMAIL_USER: preserve(),
      JWT_ACCESS_SECRET: preserve(),
      JWT_REFRESH_SECRET: preserve(),
      LOG_LEVEL: preserve(),
      NODE_ENV: preserve(),
      OTP_PEPPER: preserve(),
      REGISTRATION_EMAIL_VERIFICATION: preserve(),
      RESEND_API_KEY: preserve(),
      SENDGRID_API_KEY: preserve()
    }
  });

  return project('vocabulary-platform', {
    resources: [web, Postgres, postgresVolume]
  });
});
