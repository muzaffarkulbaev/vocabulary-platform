import type { paths } from './generated/schema';

export type BackendPaths = paths;

export type Permission =
  | 'profile.read.own'
  | 'workspaces.manage.own'
  | 'vocabulary.manage.own'
  | 'training.use.own'
  | 'statistics.read.own'
  | 'admin.users.read.any'
  | 'admin.workspaces.read.any'
  | 'admin.vocabulary.read.any';

export interface Envelope<T, M = Record<string, unknown>> {
  data: T;
  meta: M;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  status: 'ACTIVE' | 'BLOCKED' | 'DELETED';
  timezone: string;
  permissions?: Permission[];
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  accessTokenExpiresAt: string;
}

export interface RegistrationOtpResponse {
  message: string;
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

export type RegistrationResponse = RegistrationOtpResponse | AuthResponse;

export interface Language {
  code: string;
  englishName: string;
  nativeName: string;
  script: string | null;
  textDirection: 'LTR' | 'RTL';
  active: boolean;
}

export interface Workspace {
  id: string;
  learningLanguageCode: string;
  baseLanguageCode: string;
  name: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  code: string;
  title: string;
  description: string | null;
  active: boolean;
  sortOrder: number;
}

export interface WordProgress {
  state: 'NEW' | 'LEARNING' | 'REVIEW' | 'MASTERED' | 'DIFFICULT';
  dueAt: string;
  lastReviewedAt: string | null;
  difficulty: number;
  stability: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  masteryScore: number;
}

export interface Word {
  id: string;
  scope: 'USER' | 'GLOBAL';
  learningLanguageCode: string;
  baseLanguageCode: string;
  term: string;
  targetDefinition: string | null;
  baseMeaning: string;
  exampleTarget: string | null;
  exampleBase: string | null;
  partOfSpeech: string | null;
  pronunciation: string | null;
  notes: string | null;
  metadata: Record<string, unknown> | null;
  topic: Topic | null;
  progress: WordProgress | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface PaginationMeta {
  limit: number;
  offset: number;
  total: number;
  hasMore: boolean;
}

export interface TrainingSessionItem {
  id: string;
  vocabularyEntryId: string;
  position: number;
  term: string;
  targetDefinition: string | null;
  baseMeaning: string;
  exampleTarget: string | null;
  exampleBase: string | null;
  metadata: Record<string, unknown> | null;
}

export interface TrainingSession {
  id: string;
  workspaceId: string;
  source: 'USER' | 'GLOBAL' | 'MIXED';
  count: number;
  status: 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  expiresAt: string;
  completedAt: string | null;
  createdAt: string;
  items?: TrainingSessionItem[];
}

export type GameType = 'FLASHCARDS' | 'MEMORY' | 'QUIZ' | 'MATCHING';
export type ReviewRating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';

export interface GameRound<TPayload = unknown> {
  id: string;
  workspaceId: string;
  sessionId: string;
  gameType: GameType;
  status: 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  payload: TPayload;
  result: unknown;
  score: number;
  startedAt: string;
  expiresAt: string;
  completedAt: string | null;
}

export interface FlashcardPayload {
  cards: Array<{
    cardId: string;
    vocabularyEntryId: string;
    front: { term: string; targetDefinition: string | null };
    back: {
      baseMeaning: string;
      exampleTarget: string | null;
      exampleBase: string | null;
      metadata: Record<string, unknown> | null;
    };
    answered: boolean;
  }>;
}

export interface MemoryPayload {
  cards: Array<{ cardId: string; side: 'TERM' | 'MEANING'; value: string; matched: boolean }>;
}

export interface QuizPayload {
  questions: Array<{
    questionId: string;
    term: string;
    options: Array<{ optionId: string; value: string }>;
    answered: boolean;
  }>;
}

export interface MatchingPayload {
  left: Array<{ id: string; value: string; found: boolean }>;
  right: Array<{ id: string; value: string; found: boolean }>;
}

export interface OverviewStats {
  workspaceId: string;
  personalWordsTotal: number;
  globalWordsAvailable: number;
  addedToday: number;
  addedLast7Days: number;
  reviewsToday: number;
  dueNow: number;
  newCount: number;
  learningCount: number;
  masteredCount: number;
  difficultCount: number;
  reviewAccuracy: number | null;
  currentStreak: number;
  learningTimeTodaySeconds: number;
}

export interface DailyStats {
  date: string;
  addedWords: number;
  reviews: number;
  correctAnswers: number;
  incorrectAnswers: number;
  completedGames: number;
}

export interface GamesStats {
  totalCompleted: number;
  byType: Record<string, { completed: number; score: number }>;
  rounds: Array<{
    id: string;
    gameType: GameType;
    score: number;
    completedAt: string | null;
    result: unknown;
  }>;
}
