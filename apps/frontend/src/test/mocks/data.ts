import type {
  DailyStats,
  FlashcardPayload,
  GameRound,
  MatchingPayload,
  MemoryPayload,
  QuizPayload,
  Topic,
  User,
  Word,
  Workspace
} from '../../api/types';

export const demoUser: User = {
  id: '11111111-1111-4111-8111-111111111111',
  fullName: 'Demo User',
  email: 'demo@example.com',
  status: 'ACTIVE',
  timezone: 'UTC',
  permissions: [
    'profile.read.own',
    'workspaces.manage.own',
    'vocabulary.manage.own',
    'training.use.own',
    'statistics.read.own'
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

export const adminUser: User = {
  ...demoUser,
  id: '22222222-2222-4222-8222-222222222222',
  fullName: 'Demo Admin',
  email: 'admin@example.com',
  permissions: [
    ...(demoUser.permissions ?? []),
    'admin.users.read.any',
    'admin.workspaces.read.any',
    'admin.vocabulary.read.any'
  ]
};

export const languages = [
  {
    code: 'en',
    englishName: 'English',
    nativeName: 'English',
    script: 'Latn',
    textDirection: 'LTR',
    active: true
  },
  {
    code: 'ru',
    englishName: 'Russian',
    nativeName: 'Русский',
    script: 'Cyrl',
    textDirection: 'LTR',
    active: true
  },
  {
    code: 'zh-Hans',
    englishName: 'Chinese Simplified',
    nativeName: '简体中文',
    script: 'Hans',
    textDirection: 'LTR',
    active: true
  }
] as const;

export const topics: Topic[] = [
  'travel',
  'daily-life',
  'work',
  'education',
  'technology',
  'health',
  'sport',
  'food',
  'shopping',
  'nature'
].map((code, index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  code,
  title: code.replace('-', ' '),
  description: null,
  active: true,
  sortOrder: index + 1
}));

export const workspace: Workspace = {
  id: '33333333-3333-4333-8333-333333333333',
  learningLanguageCode: 'en',
  baseLanguageCode: 'ru',
  name: 'English → Русский',
  isDefault: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

export function makeWords(count = 12, scope: 'USER' | 'GLOBAL' = 'USER'): Word[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${scope === 'USER' ? '44444444' : '55555555'}-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    scope,
    learningLanguageCode: 'en',
    baseLanguageCode: 'ru',
    term: `${scope.toLowerCase()} word ${index + 1}`,
    targetDefinition: `definition ${index + 1}`,
    baseMeaning: `значение ${index + 1}`,
    exampleTarget: `Example ${index + 1}`,
    exampleBase: `Пример ${index + 1}`,
    partOfSpeech: 'noun',
    pronunciation: null,
    notes: null,
    metadata: null,
    topic: topics[index % topics.length],
    progress: {
      state:
        index % 4 === 0
          ? 'NEW'
          : index % 4 === 1
            ? 'LEARNING'
            : index % 4 === 2
              ? 'REVIEW'
              : 'MASTERED',
      dueAt: new Date().toISOString(),
      lastReviewedAt: null,
      difficulty: 0,
      stability: 0,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      masteryScore: 0
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    deletedAt: null
  }));
}

export const daily: DailyStats[] = Array.from({ length: 7 }, (_, index) => ({
  date: `2026-08-${String(index + 1).padStart(2, '0')}`,
  addedWords: index,
  reviews: index + 1,
  correctAnswers: index,
  incorrectAnswers: index % 2,
  completedGames: index % 3
}));

export function makeRound(gameType: GameRound['gameType'], roundId: string): GameRound {
  const words = makeWords(10);
  const base = {
    id: roundId,
    workspaceId: workspace.id,
    sessionId: '66666666-6666-4666-8666-666666666666',
    gameType,
    status: 'ACTIVE' as const,
    result: null,
    score: 0,
    startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    completedAt: null
  };
  if (gameType === 'FLASHCARDS') {
    return {
      ...base,
      payload: {
        cards: words.map((word) => ({
          cardId: `card-${word.id}`,
          vocabularyEntryId: word.id,
          front: { term: word.term, targetDefinition: word.targetDefinition },
          back: {
            baseMeaning: word.baseMeaning,
            exampleTarget: word.exampleTarget,
            exampleBase: word.exampleBase,
            metadata: null
          },
          answered: false
        }))
      } satisfies FlashcardPayload
    };
  }
  if (gameType === 'MEMORY') {
    return {
      ...base,
      payload: {
        cards: words.slice(0, 8).flatMap((word) => [
          { cardId: `t-${word.id}`, side: 'TERM' as const, value: word.term, matched: false },
          {
            cardId: `m-${word.id}`,
            side: 'MEANING' as const,
            value: word.baseMeaning,
            matched: false
          }
        ])
      } satisfies MemoryPayload
    };
  }
  if (gameType === 'QUIZ') {
    return {
      ...base,
      payload: {
        questions: words.map((word, index) => ({
          questionId: `q-${word.id}`,
          term: word.term,
          options: words.slice(0, 4).map((option, optionIndex) => ({
            optionId: optionIndex === 0 ? `correct-${word.id}` : `o-${index}-${optionIndex}`,
            value:
              optionIndex === 0 ? (word.targetDefinition ?? '') : (option.targetDefinition ?? '')
          })),
          answered: false
        }))
      } satisfies QuizPayload
    };
  }
  return {
    ...base,
    payload: {
      left: words
        .slice(0, 10)
        .map((word) => ({ id: `l-${word.id}`, value: word.term, found: false })),
      right: words
        .slice(0, 10)
        .map((word) => ({ id: `r-${word.id}`, value: word.baseMeaning, found: false }))
    } satisfies MatchingPayload
  };
}
