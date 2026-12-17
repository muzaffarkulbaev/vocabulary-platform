import { Router } from 'express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import rateLimit from 'express-rate-limit';
import type { Env } from '../../config/env.js';
import type { AuthService } from '../../application/authService.js';
import type { RbacService } from '../../application/rbac.js';
import type { AdminService } from '../../application/adminService.js';
import type { GameService } from '../../application/gameService.js';
import type { ReviewService } from '../../application/reviewService.js';
import type { StatisticsService } from '../../application/statisticsService.js';
import type { TrainingService } from '../../application/trainingService.js';
import type { CatalogService, VocabularyService } from '../../application/vocabularyService.js';
import type { LanguageService, WorkspaceService } from '../../application/workspaceService.js';
import type { TokenService } from '../../infrastructure/tokenService.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { accepted, created, noContent, ok } from './response.js';
import {
  adminUsersQuery,
  catalogQuery,
  dailyQuery,
  gameStartParams,
  gamesQuery,
  idParams,
  loginSchema,
  registerResendOtpSchema,
  registerSchema,
  registerVerifySchema,
  reviewRateBody,
  trainingCreateSchema,
  wordCreateSchema,
  wordListQuery,
  wordPatchSchema,
  workspaceCreateSchema,
  workspacePatchSchema
} from './schemas.js';
import { paginationQuerySchema } from '../../shared/pagination.js';

interface RouteDeps {
  env: Env;
  tokenService: TokenService;
  rbacService: RbacService;
  authService: AuthService;
  languageService: LanguageService;
  workspaceService: WorkspaceService;
  vocabularyService: VocabularyService;
  catalogService: CatalogService;
  trainingService: TrainingService;
  gameService: GameService;
  reviewService: ReviewService;
  statisticsService: StatisticsService;
  adminService: AdminService;
}

export function createApiRouter(deps: RouteDeps) {
  const router = Router();
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 25,
    standardHeaders: true,
    legacyHeaders: false
  });
  const refreshLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false
  });
  const gameLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 240,
    standardHeaders: true,
    legacyHeaders: false
  });
  const requireUser = requireAuth(deps.tokenService, deps.rbacService);

  router.post(
    '/auth/register',
    authLimiter,
    validate({ body: registerSchema }),
    asyncHandler(async (req, res) => {
      const result = await deps.authService.register(req.body, sessionInput(req));
      if ('accessToken' in result) {
        setRefreshCookie(res, deps.env, result.refreshToken, result.refreshTokenExpiresAt);
        created(res, {
          user: result.user,
          accessToken: result.accessToken,
          accessTokenExpiresAt: result.accessTokenExpiresAt.toISOString()
        });
        return;
      }
      accepted(res, result);
    })
  );

  router.post(
    '/auth/register/verify',
    authLimiter,
    validate({ body: registerVerifySchema }),
    asyncHandler(async (req, res) => {
      const result = await deps.authService.verifyRegistrationOtp(req.body, sessionInput(req));
      setRefreshCookie(res, deps.env, result.refreshToken, result.refreshTokenExpiresAt);
      created(res, {
        user: result.user,
        accessToken: result.accessToken,
        accessTokenExpiresAt: result.accessTokenExpiresAt.toISOString()
      });
    })
  );

  router.post(
    '/auth/register/resend-otp',
    authLimiter,
    validate({ body: registerResendOtpSchema }),
    asyncHandler(async (req, res) => {
      accepted(res, await deps.authService.resendRegistrationOtp(req.body, sessionInput(req)));
    })
  );

  router.post(
    '/auth/login',
    authLimiter,
    validate({ body: loginSchema }),
    asyncHandler(async (req, res) => {
      const result = await deps.authService.login(req.body, sessionInput(req));
      setRefreshCookie(res, deps.env, result.refreshToken, result.refreshTokenExpiresAt);
      ok(res, {
        user: result.user,
        accessToken: result.accessToken,
        accessTokenExpiresAt: result.accessTokenExpiresAt.toISOString()
      });
    })
  );

  router.post(
    '/auth/refresh',
    refreshLimiter,
    asyncHandler(async (req, res) => {
      const result = await deps.authService.refresh(
        req.cookies.refreshToken as string | undefined,
        sessionInput(req)
      );
      setRefreshCookie(res, deps.env, result.refreshToken, result.refreshTokenExpiresAt);
      ok(res, {
        user: result.user,
        accessToken: result.accessToken,
        accessTokenExpiresAt: result.accessTokenExpiresAt.toISOString()
      });
    })
  );

  router.post(
    '/auth/logout',
    refreshLimiter,
    asyncHandler(async (req, res) => {
      await deps.authService.logout(req.cookies.refreshToken as string | undefined);
      clearRefreshCookie(res, deps.env);
      noContent(res);
    })
  );

  router.post(
    '/auth/logout-all',
    requireUser,
    asyncHandler(async (req, res) => {
      await deps.authService.logoutAll(req.auth!.userId);
      clearRefreshCookie(res, deps.env);
      noContent(res);
    })
  );

  router.get(
    '/auth/me',
    requireUser,
    asyncHandler(async (req, res) => {
      ok(res, await deps.authService.me(req.auth!.userId));
    })
  );

  router.get(
    '/languages',
    requireUser,
    asyncHandler(async (_req, res) => {
      ok(res, await deps.languageService.list());
    })
  );

  router.get(
    '/workspaces',
    requireUser,
    requirePermission('workspaces.manage.own'),
    asyncHandler(async (req, res) => {
      ok(res, await deps.workspaceService.list(req.auth!.userId));
    })
  );

  router.post(
    '/workspaces',
    requireUser,
    requirePermission('workspaces.manage.own'),
    validate({ body: workspaceCreateSchema }),
    asyncHandler(async (req, res) => {
      created(res, await deps.workspaceService.create(req.auth!.userId, req.body));
    })
  );

  router.get(
    '/workspaces/:workspaceId',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(res, await deps.workspaceService.get(req.auth!.userId, param(req, 'workspaceId')));
    })
  );

  router.patch(
    '/workspaces/:workspaceId',
    requireUser,
    validate({ params: idParams, body: workspacePatchSchema }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.workspaceService.update(req.auth!.userId, param(req, 'workspaceId'), req.body)
      );
    })
  );

  router.delete(
    '/workspaces/:workspaceId',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      await deps.workspaceService.remove(req.auth!.userId, param(req, 'workspaceId'));
      noContent(res);
    })
  );

  router.post(
    '/workspaces/:workspaceId/default',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(res, await deps.workspaceService.setDefault(req.auth!.userId, param(req, 'workspaceId')));
    })
  );

  router.get(
    '/workspaces/:workspaceId/words',
    requireUser,
    requirePermission('vocabulary.manage.own'),
    validate({ params: idParams, query: wordListQuery }),
    asyncHandler(async (req, res) => {
      const result = await deps.vocabularyService.list(
        req.auth!.userId,
        param(req, 'workspaceId'),
        req.query as never
      );
      ok(res, result.data, result.meta);
    })
  );

  router.post(
    '/workspaces/:workspaceId/words',
    requireUser,
    requirePermission('vocabulary.manage.own'),
    validate({ params: idParams, body: wordCreateSchema }),
    asyncHandler(async (req, res) => {
      created(
        res,
        await deps.vocabularyService.create(req.auth!.userId, param(req, 'workspaceId'), req.body)
      );
    })
  );

  router.get(
    '/workspaces/:workspaceId/words/:wordId',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.vocabularyService.get(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'wordId')
        )
      );
    })
  );

  router.patch(
    '/workspaces/:workspaceId/words/:wordId',
    requireUser,
    validate({ params: idParams, body: wordPatchSchema }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.vocabularyService.update(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'wordId'),
          req.body
        )
      );
    })
  );

  router.delete(
    '/workspaces/:workspaceId/words/:wordId',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      await deps.vocabularyService.remove(
        req.auth!.userId,
        param(req, 'workspaceId'),
        param(req, 'wordId')
      );
      noContent(res);
    })
  );

  router.get(
    '/workspaces/:workspaceId/catalog/topics',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(res, await deps.catalogService.topics(req.auth!.userId, param(req, 'workspaceId')));
    })
  );

  router.get(
    '/workspaces/:workspaceId/catalog/words',
    requireUser,
    validate({ params: idParams, query: catalogQuery }),
    asyncHandler(async (req, res) => {
      const result = await deps.catalogService.words(
        req.auth!.userId,
        param(req, 'workspaceId'),
        req.query as never
      );
      ok(res, result.data, result.meta);
    })
  );

  router.get(
    '/workspaces/:workspaceId/catalog/words/:wordId',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.catalogService.getWord(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'wordId')
        )
      );
    })
  );

  router.post(
    '/workspaces/:workspaceId/training-sessions',
    requireUser,
    requirePermission('training.use.own'),
    validate({ params: idParams, body: trainingCreateSchema }),
    asyncHandler(async (req, res) => {
      created(
        res,
        await deps.trainingService.create(req.auth!.userId, param(req, 'workspaceId'), req.body)
      );
    })
  );

  router.get(
    '/workspaces/:workspaceId/training-sessions/:sessionId',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.trainingService.get(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'sessionId')
        )
      );
    })
  );

  router.post(
    '/workspaces/:workspaceId/training-sessions/:sessionId/complete',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.trainingService.complete(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'sessionId')
        )
      );
    })
  );

  router.post(
    '/workspaces/:workspaceId/training-sessions/:sessionId/games/:gameType/start',
    requireUser,
    gameLimiter,
    validate({ params: gameStartParams }),
    asyncHandler(async (req, res) => {
      created(
        res,
        await deps.gameService.start(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'sessionId'),
          param(req, 'gameType') as never
        )
      );
    })
  );

  router.get(
    '/workspaces/:workspaceId/game-rounds/:roundId',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.gameService.get(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'roundId')
        )
      );
    })
  );

  router.post(
    '/workspaces/:workspaceId/game-rounds/:roundId/answer',
    requireUser,
    gameLimiter,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.gameService.answer(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'roundId'),
          req.body
        )
      );
    })
  );

  router.post(
    '/workspaces/:workspaceId/game-rounds/:roundId/complete',
    requireUser,
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.gameService.complete(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'roundId')
        )
      );
    })
  );

  router.get(
    '/workspaces/:workspaceId/reviews/due',
    requireUser,
    validate({ params: idParams, query: paginationQuerySchema }),
    asyncHandler(async (req, res) => {
      const result = await deps.reviewService.due(
        req.auth!.userId,
        param(req, 'workspaceId'),
        req.query as never
      );
      ok(res, result.data, result.meta);
    })
  );

  router.post(
    '/workspaces/:workspaceId/reviews/:wordId/rate',
    requireUser,
    validate({ params: idParams, body: reviewRateBody }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.reviewService.rate(
          req.auth!.userId,
          param(req, 'workspaceId'),
          param(req, 'wordId'),
          req.body.rating
        )
      );
    })
  );

  router.get(
    '/workspaces/:workspaceId/statistics/overview',
    requireUser,
    requirePermission('statistics.read.own'),
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(res, await deps.statisticsService.overview(req.auth!.userId, param(req, 'workspaceId')));
    })
  );

  router.get(
    '/workspaces/:workspaceId/statistics/daily',
    requireUser,
    validate({ params: idParams, query: dailyQuery }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.statisticsService.daily(
          req.auth!.userId,
          param(req, 'workspaceId'),
          req.query.range as '7d' | '30d'
        )
      );
    })
  );

  router.get(
    '/workspaces/:workspaceId/statistics/games',
    requireUser,
    validate({ params: idParams, query: gamesQuery }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.statisticsService.games(
          req.auth!.userId,
          param(req, 'workspaceId'),
          req.query as never
        )
      );
    })
  );

  router.get(
    '/statistics/summary',
    requireUser,
    asyncHandler(async (req, res) => {
      ok(res, await deps.statisticsService.summary(req.auth!.userId));
    })
  );

  router.get(
    '/admin/users',
    requireUser,
    requirePermission('admin.users.read.any'),
    validate({ query: adminUsersQuery }),
    asyncHandler(async (req, res) => {
      const result = await deps.adminService.listUsers(
        req.auth!.userId,
        req.requestId,
        req.query as never
      );
      ok(res, result.data, result.meta);
    })
  );

  router.get(
    '/admin/users/:userId',
    requireUser,
    requirePermission('admin.users.read.any'),
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.adminService.getUser(req.auth!.userId, req.requestId, param(req, 'userId'))
      );
    })
  );

  router.get(
    '/admin/users/:userId/workspaces',
    requireUser,
    requirePermission('admin.workspaces.read.any'),
    validate({ params: idParams }),
    asyncHandler(async (req, res) => {
      ok(
        res,
        await deps.adminService.userWorkspaces(
          req.auth!.userId,
          req.requestId,
          param(req, 'userId')
        )
      );
    })
  );

  router.get(
    '/admin/users/:userId/workspaces/:workspaceId/words',
    requireUser,
    requirePermission('admin.vocabulary.read.any'),
    validate({ params: idParams, query: paginationQuerySchema }),
    asyncHandler(async (req, res) => {
      const result = await deps.adminService.userWorkspaceWords(
        req.auth!.userId,
        req.requestId,
        param(req, 'userId'),
        param(req, 'workspaceId'),
        req.query as never
      );
      ok(res, result.data, result.meta);
    })
  );

  return router;
}

function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void> | void
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function sessionInput(req: { get(name: string): string | undefined; ip?: string }) {
  return { userAgent: req.get('user-agent'), ip: req.ip };
}

function param(req: Request, name: string): string {
  const value = req.params[name];
  return Array.isArray(value) ? value[0] : value;
}

function setRefreshCookie(
  res: { cookie(name: string, value: string, options: Record<string, unknown>): void },
  env: Env,
  token: string,
  expiresAt: Date
) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    domain: env.COOKIE_DOMAIN,
    path: '/api/v1/auth',
    expires: expiresAt
  });
}

function clearRefreshCookie(
  res: { clearCookie(name: string, options: Record<string, unknown>): void },
  env: Env
) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    domain: env.COOKIE_DOMAIN,
    path: '/api/v1/auth'
  });
}
