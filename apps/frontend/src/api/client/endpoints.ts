import { api, unwrap, unwrapPage } from './apiClient';
import type {
  AuthResponse,
  DailyStats,
  GameRound,
  GameType,
  GamesStats,
  Language,
  MatchingPayload,
  MemoryPayload,
  OverviewStats,
  PaginationMeta,
  QuizPayload,
  RegistrationOtpResponse,
  RegistrationResponse,
  ReviewRating,
  Topic,
  TrainingSession,
  User,
  Word,
  Workspace
} from '../types';

export const authApi = {
  register: (body: { name: string; email: string; password: string; timezone?: string }) =>
    unwrap<RegistrationResponse>(api.post('/auth/register', body)),
  verifyRegistration: (body: { email: string; code: string }) =>
    unwrap<AuthResponse>(api.post('/auth/register/verify', body)),
  resendRegistrationOtp: (body: { email: string }) =>
    unwrap<RegistrationOtpResponse>(api.post('/auth/register/resend-otp', body)),
  login: (body: { email: string; password: string }) =>
    unwrap<AuthResponse>(api.post('/auth/login', body)),
  refresh: () => unwrap<AuthResponse>(api.post('/auth/refresh')),
  logout: () => api.post('/auth/logout'),
  logoutAll: () => api.post('/auth/logout-all'),
  me: () => unwrap<User>(api.get('/auth/me'))
};

export const languageApi = {
  list: () => unwrap<Language[]>(api.get('/languages'))
};

export const workspaceApi = {
  list: () => unwrap<Workspace[]>(api.get('/workspaces')),
  create: (body: {
    learningLanguageCode: string;
    baseLanguageCode: string;
    name?: string;
    isDefault?: boolean;
  }) => unwrap<Workspace>(api.post('/workspaces', body)),
  get: (workspaceId: string) => unwrap<Workspace>(api.get(`/workspaces/${workspaceId}`)),
  update: (workspaceId: string, body: { name?: string | null }) =>
    unwrap<Workspace>(api.patch(`/workspaces/${workspaceId}`, body)),
  remove: (workspaceId: string) => api.delete(`/workspaces/${workspaceId}`),
  setDefault: (workspaceId: string) =>
    unwrap<Workspace>(api.post(`/workspaces/${workspaceId}/default`))
};

export interface WordQuery {
  search?: string;
  topicId?: string;
  partOfSpeech?: string;
  state?: string;
  sort?: string;
  limit?: number;
  offset?: number;
}

export interface WordPayload {
  term: string;
  baseMeaning: string;
  targetDefinition?: string;
  exampleTarget?: string;
  exampleBase?: string;
  partOfSpeech?: string;
  pronunciation?: string;
  notes?: string;
  topicId?: string | null;
  metadata?: Record<string, unknown>;
}

export const vocabularyApi = {
  list: (workspaceId: string, params: WordQuery) =>
    unwrapPage<Word[], PaginationMeta>(api.get(`/workspaces/${workspaceId}/words`, { params })),
  create: (workspaceId: string, body: WordPayload) =>
    unwrap<Word>(api.post(`/workspaces/${workspaceId}/words`, body)),
  get: (workspaceId: string, wordId: string) =>
    unwrap<Word>(api.get(`/workspaces/${workspaceId}/words/${wordId}`)),
  update: (workspaceId: string, wordId: string, body: Partial<WordPayload>) =>
    unwrap<Word>(api.patch(`/workspaces/${workspaceId}/words/${wordId}`, body)),
  remove: (workspaceId: string, wordId: string) =>
    api.delete(`/workspaces/${workspaceId}/words/${wordId}`)
};

export const catalogApi = {
  topics: (workspaceId: string) =>
    unwrap<Topic[]>(api.get(`/workspaces/${workspaceId}/catalog/topics`)),
  words: (workspaceId: string, params: WordQuery) =>
    unwrapPage<Word[], PaginationMeta>(
      api.get(`/workspaces/${workspaceId}/catalog/words`, { params })
    ),
  getWord: (workspaceId: string, wordId: string) =>
    unwrap<Word>(api.get(`/workspaces/${workspaceId}/catalog/words/${wordId}`))
};

export const trainingApi = {
  create: (
    workspaceId: string,
    body: { count: number; source: 'USER' | 'GLOBAL' | 'MIXED'; topicIds: string[] }
  ) => unwrap<TrainingSession>(api.post(`/workspaces/${workspaceId}/training-sessions`, body)),
  get: (workspaceId: string, sessionId: string) =>
    unwrap<TrainingSession>(api.get(`/workspaces/${workspaceId}/training-sessions/${sessionId}`)),
  complete: (workspaceId: string, sessionId: string) =>
    unwrap<TrainingSession>(
      api.post(`/workspaces/${workspaceId}/training-sessions/${sessionId}/complete`)
    )
};

export const gamesApi = {
  start: <TPayload>(workspaceId: string, sessionId: string, gameType: GameType) =>
    unwrap<GameRound<TPayload>>(
      api.post(`/workspaces/${workspaceId}/training-sessions/${sessionId}/games/${gameType}/start`)
    ),
  get: <TPayload>(workspaceId: string, roundId: string) =>
    unwrap<GameRound<TPayload>>(api.get(`/workspaces/${workspaceId}/game-rounds/${roundId}`)),
  answer: (workspaceId: string, roundId: string, body: unknown) =>
    unwrap<Record<string, unknown>>(
      api.post(`/workspaces/${workspaceId}/game-rounds/${roundId}/answer`, body)
    ),
  complete: (workspaceId: string, roundId: string) =>
    unwrap<GameRound>(api.post(`/workspaces/${workspaceId}/game-rounds/${roundId}/complete`))
};

export type AnyGamePayload = MatchingPayload | MemoryPayload | QuizPayload | unknown;

export const reviewsApi = {
  due: (workspaceId: string, params: { limit?: number; offset?: number }) =>
    unwrapPage<Word[], PaginationMeta>(
      api.get(`/workspaces/${workspaceId}/reviews/due`, { params })
    ),
  rate: (workspaceId: string, wordId: string, rating: ReviewRating) =>
    unwrap<{ progress: unknown; reviewAttemptId: string }>(
      api.post(`/workspaces/${workspaceId}/reviews/${wordId}/rate`, { rating })
    )
};

export const statisticsApi = {
  overview: (workspaceId: string) =>
    unwrap<OverviewStats>(api.get(`/workspaces/${workspaceId}/statistics/overview`)),
  daily: (workspaceId: string, range: '7d' | '30d') =>
    unwrap<DailyStats[]>(
      api.get(`/workspaces/${workspaceId}/statistics/daily`, { params: { range } })
    ),
  games: (workspaceId: string, params: { from?: string; to?: string }) =>
    unwrap<GamesStats>(api.get(`/workspaces/${workspaceId}/statistics/games`, { params })),
  summary: () =>
    unwrap<Array<{ workspaceId: string; overview: OverviewStats }>>(api.get('/statistics/summary'))
};

export const adminApi = {
  users: (params: { search?: string; limit?: number; offset?: number }) =>
    unwrapPage<User[], PaginationMeta>(api.get('/admin/users', { params })),
  user: (userId: string) => unwrap<User>(api.get(`/admin/users/${userId}`)),
  workspaces: (userId: string) => unwrap<Workspace[]>(api.get(`/admin/users/${userId}/workspaces`)),
  words: (userId: string, workspaceId: string, params: { limit?: number; offset?: number }) =>
    unwrapPage<Word[], PaginationMeta>(
      api.get(`/admin/users/${userId}/workspaces/${workspaceId}/words`, { params })
    )
};
