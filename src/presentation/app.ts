import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import type pino from 'pino';
import type { Env } from '../config/env.js';
import type { PrismaClient } from '../generated/prisma/client.js';
import { AdminService } from '../application/adminService.js';
import { AuthService } from '../application/authService.js';
import { GameService } from '../application/gameService.js';
import { RbacService } from '../application/rbac.js';
import { ReviewService } from '../application/reviewService.js';
import { StatisticsService } from '../application/statisticsService.js';
import { TrainingService } from '../application/trainingService.js';
import { CatalogService, VocabularyService } from '../application/vocabularyService.js';
import { LanguageService, WorkspaceService } from '../application/workspaceService.js';
import type { EmailSender } from '../infrastructure/emailSender.js';
import { createEmailSender, NoopEmailSender } from '../infrastructure/emailSender.js';
import { OtpService } from '../infrastructure/otpService.js';
import { PasswordService } from '../infrastructure/passwordService.js';
import { RegistrationRateLimiter } from '../infrastructure/registrationRateLimiter.js';
import { TokenService } from '../infrastructure/tokenService.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { createApiRouter } from './http/routes.js';
import { openApiDocument } from './openapi/document.js';

export interface AppDeps {
  env: Env;
  db: PrismaClient;
  logger: pino.Logger;
  emailSender?: EmailSender;
  otpService?: OtpService;
}

export function createApp({
  env,
  db,
  logger,
  emailSender: injectedEmailSender,
  otpService: injectedOtpService
}: AppDeps) {
  const app = express();
  const tokenService = new TokenService(env);
  const rbacService = new RbacService(db);
  const passwordService = new PasswordService();
  const otpService = injectedOtpService ?? new OtpService(env.OTP_PEPPER);
  const emailSender =
    injectedEmailSender ??
    (env.NODE_ENV === 'test' || !env.REGISTRATION_EMAIL_VERIFICATION
      ? new NoopEmailSender()
      : createEmailSender(env));
  const registrationRateLimiter = new RegistrationRateLimiter();

  app.disable('x-powered-by');
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }
  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({ logger, customProps: (req: express.Request) => ({ requestId: req.requestId }) })
  );
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS origin is not allowed'));
      },
      credentials: true
    })
  );
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  app.get('/health/live', (_req, res) => {
    res.status(200).json({ data: { status: 'ok' }, meta: {} });
  });
  app.get('/health/ready', async (_req, res, next) => {
    try {
      await db.$queryRawUnsafe('SELECT 1');
      res.status(200).json({ data: { status: 'ready' }, meta: {} });
    } catch (error) {
      next(error);
    }
  });
  app.get('/openapi.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(
    '/api/v1',
    createApiRouter({
      env,
      tokenService,
      rbacService,
      authService: new AuthService(
        db,
        passwordService,
        tokenService,
        env,
        otpService,
        emailSender,
        registrationRateLimiter,
        logger
      ),
      languageService: new LanguageService(db),
      workspaceService: new WorkspaceService(db),
      vocabularyService: new VocabularyService(db),
      catalogService: new CatalogService(db),
      trainingService: new TrainingService(db),
      gameService: new GameService(db),
      reviewService: new ReviewService(db),
      statisticsService: new StatisticsService(db),
      adminService: new AdminService(db)
    })
  );

  const frontendDist = path.resolve(process.cwd(), 'apps/frontend/dist');
  const frontendIndex = path.join(frontendDist, 'index.html');
  if (existsSync(frontendIndex)) {
    app.use(
      '/assets',
      express.static(path.join(frontendDist, 'assets'), {
        index: false,
        maxAge: env.NODE_ENV === 'production' ? '1y' : 0,
        immutable: env.NODE_ENV === 'production'
      })
    );
    app.use(
      express.static(frontendDist, {
        index: false,
        maxAge: 0
      })
    );
    app.use((req, res, next) => {
      const isFrontendNavigation =
        (req.method === 'GET' || req.method === 'HEAD') &&
        !req.path.startsWith('/api/') &&
        !req.path.startsWith('/assets/') &&
        !req.path.startsWith('/health/') &&
        !req.path.startsWith('/docs') &&
        req.path !== '/openapi.json' &&
        Boolean(req.accepts('html'));
      if (!isFrontendNavigation) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(frontendIndex);
    });
  }

  app.use(errorHandler(logger, env.NODE_ENV));
  return app;
}
