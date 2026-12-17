import type {
  GameRound,
  Language,
  Topic,
  TrainingSession,
  TrainingSessionItem,
  User,
  UserWordProgress,
  VocabularyEntry,
  Workspace
} from '../generated/prisma/client.js';
import { toIso } from '../shared/time.js';

export function publicUser(
  user: Pick<User, 'id' | 'fullName' | 'email' | 'status' | 'timezone' | 'createdAt' | 'updatedAt'>
) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    status: user.status,
    timezone: user.timezone,
    createdAt: toIso(user.createdAt),
    updatedAt: toIso(user.updatedAt)
  };
}

export function publicLanguage(language: Language) {
  return {
    code: language.code,
    englishName: language.englishName,
    nativeName: language.nativeName,
    script: language.script,
    textDirection: language.textDirection,
    active: language.active
  };
}

export function publicWorkspace(workspace: Workspace) {
  return {
    id: workspace.id,
    learningLanguageCode: workspace.learningLanguageCode,
    baseLanguageCode: workspace.baseLanguageCode,
    name: workspace.name,
    isDefault: workspace.isDefault,
    createdAt: toIso(workspace.createdAt),
    updatedAt: toIso(workspace.updatedAt)
  };
}

export function publicTopic(topic: Topic) {
  return {
    id: topic.id,
    code: topic.code,
    title: topic.title,
    description: topic.description,
    active: topic.active,
    sortOrder: topic.sortOrder
  };
}

export function publicWord(
  word: VocabularyEntry & { progress?: UserWordProgress | null; topic?: Topic | null }
) {
  return {
    id: word.id,
    scope: word.scope,
    learningLanguageCode: word.learningLanguageCode,
    baseLanguageCode: word.baseLanguageCode,
    term: word.term,
    targetDefinition: word.targetDefinition,
    baseMeaning: word.baseMeaning,
    exampleTarget: word.exampleTarget,
    exampleBase: word.exampleBase,
    partOfSpeech: word.partOfSpeech,
    pronunciation: word.pronunciation,
    notes: word.notes,
    metadata: word.metadata,
    topic: word.topic ? publicTopic(word.topic) : null,
    progress: word.progress ? publicProgress(word.progress) : null,
    createdAt: toIso(word.createdAt),
    updatedAt: toIso(word.updatedAt),
    deletedAt: word.deletedAt ? toIso(word.deletedAt) : null
  };
}

export function publicProgress(progress: UserWordProgress) {
  return {
    state: progress.state,
    dueAt: toIso(progress.dueAt),
    lastReviewedAt: progress.lastReviewedAt ? toIso(progress.lastReviewedAt) : null,
    difficulty: progress.difficulty,
    stability: progress.stability,
    scheduledDays: progress.scheduledDays,
    reps: progress.reps,
    lapses: progress.lapses,
    masteryScore: progress.masteryScore
  };
}

export function publicTrainingSession(
  session: TrainingSession & { items?: TrainingSessionItem[] }
) {
  return {
    id: session.id,
    workspaceId: session.workspaceId,
    source: session.source,
    count: session.count,
    status: session.status,
    expiresAt: toIso(session.expiresAt),
    completedAt: session.completedAt ? toIso(session.completedAt) : null,
    createdAt: toIso(session.createdAt),
    items: session.items?.map((item) => ({
      id: item.id,
      vocabularyEntryId: item.vocabularyEntryId,
      position: item.position,
      term: item.term,
      targetDefinition: item.targetDefinition,
      baseMeaning: item.baseMeaning,
      exampleTarget: item.exampleTarget,
      exampleBase: item.exampleBase,
      metadata: item.metadata
    }))
  };
}

export function publicGameRound(round: GameRound, payload: unknown) {
  return {
    id: round.id,
    workspaceId: round.workspaceId,
    sessionId: round.sessionId,
    gameType: round.gameType,
    status: round.status,
    payload,
    result: round.result,
    score: round.score,
    startedAt: toIso(round.startedAt),
    expiresAt: toIso(round.expiresAt),
    completedAt: round.completedAt ? toIso(round.completedAt) : null
  };
}
