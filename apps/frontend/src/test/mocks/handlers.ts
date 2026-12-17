import { http, HttpResponse } from 'msw';
import {
  adminUser,
  daily,
  demoUser,
  languages,
  makeRound,
  makeWords,
  topics,
  workspace
} from './data';
import type { GameRound, GameType, User, Workspace } from '../../api/types';

const api = '*/api/v1';
let currentUser: User = demoUser;
let authenticated = false;
let pendingRegistration: { fullName: string; email: string } | null = null;
let workspaces: Workspace[] = [workspace];
let words = makeWords(12);
const catalogWords = makeWords(12, 'GLOBAL');
const rounds = new Map<string, GameRound>();
const authStorageKey = 'vocabulary-platform:msw-auth';

const envelope = <T>(data: T, meta: Record<string, unknown> = {}) =>
  HttpResponse.json({ data, meta });

function resolveUserByEmail(email: string) {
  return email === adminUser.email ? adminUser : demoUser;
}

function storage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function persistAuth(user: User) {
  currentUser = user;
  authenticated = true;
  storage()?.setItem(authStorageKey, JSON.stringify({ email: user.email }));
}

function restoreAuth() {
  if (authenticated) return true;
  const raw = storage()?.getItem(authStorageKey);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as { email?: string };
    if (!parsed.email) return false;
    currentUser = resolveUserByEmail(parsed.email);
    authenticated = true;
    return true;
  } catch {
    storage()?.removeItem(authStorageKey);
    return false;
  }
}

function clearAuth() {
  authenticated = false;
  currentUser = demoUser;
  storage()?.removeItem(authStorageKey);
}

export function resetMockState() {
  clearAuth();
  workspaces = [workspace];
  words = makeWords(12);
  rounds.clear();
}

export const handlers = [
  http.post(`${api}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { name?: string; fullName?: string; email: string };
    pendingRegistration = {
      fullName: body.name ?? body.fullName ?? 'Demo User',
      email: body.email
    };
    return envelope(
      {
        message: 'If the address can be registered, a verification code has been sent.',
        expiresInSeconds: 600,
        resendAvailableInSeconds: 60
      },
      {}
    );
  }),
  http.post(`${api}/auth/register/verify`, async ({ request }) => {
    const body = (await request.json()) as { email: string; code: string };
    if (
      !pendingRegistration ||
      pendingRegistration.email !== body.email ||
      !/^[0-9]{6}$/u.test(body.code)
    ) {
      return HttpResponse.json(
        {
          error: {
            code: 'OTP_INVALID_OR_EXPIRED',
            message: 'The verification code is invalid, expired, or no longer available.',
            details: {},
            requestId: crypto.randomUUID()
          }
        },
        { status: 400 }
      );
    }
    persistAuth({
      ...demoUser,
      fullName: pendingRegistration.fullName,
      email: pendingRegistration.email
    });
    pendingRegistration = null;
    return envelope({
      user: currentUser,
      accessToken: 'msw-access-token',
      accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString()
    });
  }),
  http.post(`${api}/auth/register/resend-otp`, () =>
    envelope({
      message: 'If the address can be registered, a verification code has been sent.',
      expiresInSeconds: 600,
      resendAvailableInSeconds: 60
    })
  ),
  http.post(`${api}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string };
    persistAuth(resolveUserByEmail(body.email));
    return envelope({
      user: currentUser,
      accessToken: 'msw-access-token',
      accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString()
    });
  }),
  http.post(`${api}/auth/refresh`, () => {
    if (!restoreAuth()) {
      return HttpResponse.json(
        {
          error: {
            code: 'REFRESH_TOKEN_REQUIRED',
            message: 'Refresh token is required',
            details: {},
            requestId: crypto.randomUUID()
          }
        },
        { status: 401 }
      );
    }
    return envelope({
      user: currentUser,
      accessToken: 'msw-access-token',
      accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString()
    });
  }),
  http.post(`${api}/auth/logout`, () => {
    clearAuth();
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${api}/auth/logout-all`, () => {
    clearAuth();
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${api}/auth/me`, () => envelope(currentUser)),
  http.get(`${api}/languages`, () => envelope(languages)),
  http.get(`${api}/workspaces`, () => envelope(workspaces)),
  http.post(`${api}/workspaces`, async ({ request }) => {
    const body = (await request.json()) as Workspace;
    const created = {
      ...workspace,
      ...body,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    workspaces = [...workspaces, created];
    return envelope(created);
  }),
  http.get(`${api}/workspaces/:workspaceId`, () => envelope(workspace)),
  http.patch(`${api}/workspaces/:workspaceId`, async ({ request }) =>
    envelope({ ...workspace, ...((await request.json()) as object) })
  ),
  http.delete(`${api}/workspaces/:workspaceId`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${api}/workspaces/:workspaceId/default`, () =>
    envelope({ ...workspace, isDefault: true })
  ),
  http.get(`${api}/workspaces/:workspaceId/catalog/topics`, () => envelope(topics)),
  http.get(`${api}/workspaces/:workspaceId/catalog/words`, () =>
    envelope(catalogWords, { limit: 30, offset: 0, total: catalogWords.length, hasMore: false })
  ),
  http.get(`${api}/workspaces/:workspaceId/words`, () =>
    envelope(words, { limit: 30, offset: 0, total: words.length, hasMore: false })
  ),
  http.post(`${api}/workspaces/:workspaceId/words`, async ({ request }) => {
    const body = (await request.json()) as Partial<(typeof words)[number]>;
    const created = {
      ...words[0],
      ...body,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    words = [created, ...words];
    return envelope(created);
  }),
  http.patch(`${api}/workspaces/:workspaceId/words/:wordId`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<(typeof words)[number]>;
    words = words.map((word) => (word.id === params.wordId ? { ...word, ...body } : word));
    return envelope(words.find((word) => word.id === params.wordId) ?? words[0]);
  }),
  http.delete(`${api}/workspaces/:workspaceId/words/:wordId`, ({ params }) => {
    words = words.filter((word) => word.id !== params.wordId);
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${api}/workspaces/:workspaceId/training-sessions`, async ({ request }) => {
    const body = (await request.json()) as { count: number; source: string };
    if (body.count > words.length && body.source === 'USER') {
      return HttpResponse.json(
        {
          error: {
            code: 'NOT_ENOUGH_WORDS',
            message: 'Not enough words',
            details: { availableCount: words.length },
            requestId: crypto.randomUUID()
          }
        },
        { status: 422 }
      );
    }
    return envelope({
      id: '66666666-6666-4666-8666-666666666666',
      workspaceId: workspace.id,
      source: body.source,
      count: body.count,
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      completedAt: null,
      createdAt: new Date().toISOString(),
      items: words
        .slice(0, body.count)
        .map((word, index) => ({ ...word, position: index, vocabularyEntryId: word.id }))
    });
  }),
  http.get(`${api}/workspaces/:workspaceId/training-sessions/:sessionId`, () =>
    envelope({
      id: '66666666-6666-4666-8666-666666666666',
      workspaceId: workspace.id,
      source: 'USER',
      count: 10,
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      completedAt: null,
      createdAt: new Date().toISOString(),
      items: words
        .slice(0, 10)
        .map((word, index) => ({ ...word, position: index, vocabularyEntryId: word.id }))
    })
  ),
  http.post(`${api}/workspaces/:workspaceId/training-sessions/:sessionId/complete`, () =>
    envelope({ status: 'COMPLETED' })
  ),
  http.post(
    `${api}/workspaces/:workspaceId/training-sessions/:sessionId/games/:gameType/start`,
    ({ params }) => {
      const round = makeRound(params.gameType as GameType, crypto.randomUUID());
      rounds.set(round.id, round);
      return envelope(round);
    }
  ),
  http.get(`${api}/workspaces/:workspaceId/game-rounds/:roundId`, ({ params }) =>
    envelope(rounds.get(String(params.roundId)) ?? makeRound('FLASHCARDS', String(params.roundId)))
  ),
  http.post(`${api}/workspaces/:workspaceId/game-rounds/:roundId/answer`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return envelope({
      correct: !JSON.stringify(body).includes('wrong'),
      selectedOptionId: body.optionId,
      correctOption: { optionId: body.optionId ?? 'correct', value: 'definition 1' }
    });
  }),
  http.post(`${api}/workspaces/:workspaceId/game-rounds/:roundId/complete`, ({ params }) =>
    envelope({
      ...(rounds.get(String(params.roundId)) ?? makeRound('FLASHCARDS', String(params.roundId))),
      status: 'COMPLETED'
    })
  ),
  http.get(`${api}/workspaces/:workspaceId/reviews/due`, () =>
    envelope(words.slice(0, 5), { limit: 20, offset: 0, total: 5, hasMore: false })
  ),
  http.post(`${api}/workspaces/:workspaceId/reviews/:wordId/rate`, () =>
    envelope({ progress: {}, reviewAttemptId: crypto.randomUUID() })
  ),
  http.get(`${api}/workspaces/:workspaceId/statistics/overview`, () =>
    envelope({
      workspaceId: workspace.id,
      personalWordsTotal: words.length,
      globalWordsAvailable: catalogWords.length,
      addedToday: 2,
      addedLast7Days: 7,
      reviewsToday: 3,
      dueNow: 5,
      newCount: 4,
      learningCount: 3,
      masteredCount: 2,
      difficultCount: 1,
      reviewAccuracy: 0.82,
      currentStreak: 4,
      learningTimeTodaySeconds: 420
    })
  ),
  http.get(`${api}/workspaces/:workspaceId/statistics/daily`, () => envelope(daily)),
  http.get(`${api}/workspaces/:workspaceId/statistics/games`, () =>
    envelope({ totalCompleted: 4, byType: { FLASHCARDS: { completed: 1, score: 10 } }, rounds: [] })
  ),
  http.get(`${api}/statistics/summary`, () =>
    envelope([
      { workspaceId: workspace.id, overview: { personalWordsTotal: words.length, dueNow: 5 } }
    ])
  ),
  http.get(`${api}/admin/users`, () =>
    envelope([demoUser, adminUser], { limit: 30, offset: 0, total: 2, hasMore: false })
  ),
  http.get(`${api}/admin/users/:userId`, ({ params }) =>
    envelope(params.userId === adminUser.id ? adminUser : demoUser)
  ),
  http.get(`${api}/admin/users/:userId/workspaces`, () => envelope([workspace])),
  http.get(`${api}/admin/users/:userId/workspaces/:workspaceId/words`, () =>
    envelope(words, { limit: 50, offset: 0, total: words.length, hasMore: false })
  )
];
