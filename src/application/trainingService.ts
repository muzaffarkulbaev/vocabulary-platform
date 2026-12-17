import type {
  Prisma,
  PrismaClient,
  TrainingSession,
  TrainingSessionItem,
  VocabularyEntry
} from '../generated/prisma/client.js';
import type { RandomProvider } from '../domain/random.js';
import { MathRandomProvider, shuffle } from '../domain/random.js';
import { conflict, notFound, unprocessable } from '../shared/errors.js';
import { addDays } from '../shared/time.js';
import { assertWorkspace } from './workspaceService.js';
import { publicTrainingSession } from './serializers.js';

export class TrainingService {
  constructor(
    private readonly db: PrismaClient,
    private readonly random: RandomProvider = new MathRandomProvider()
  ) {}

  async create(
    userId: string,
    workspaceId: string,
    input: { count: number; source: 'USER' | 'GLOBAL' | 'MIXED'; topicIds?: string[] }
  ) {
    const workspace = await assertWorkspace(this.db, userId, workspaceId);
    if (input.count < 10 || input.count > 30) {
      throw unprocessable('TRAINING_COUNT_OUT_OF_RANGE', 'count must be between 10 and 30', {
        min: 10,
        max: 30
      });
    }
    const topicFilter =
      input.topicIds && input.topicIds.length > 0 ? { topicId: { in: input.topicIds } } : {};
    const [userWords, globalWords] = await Promise.all([
      input.source === 'GLOBAL'
        ? Promise.resolve([])
        : this.db.vocabularyEntry.findMany({
            where: {
              scope: 'USER',
              ownerUserId: userId,
              workspaceId,
              deletedAt: null,
              ...topicFilter
            }
          }),
      input.source === 'USER'
        ? Promise.resolve([])
        : this.db.vocabularyEntry.findMany({
            where: {
              scope: 'GLOBAL',
              learningLanguageCode: workspace.learningLanguageCode,
              baseLanguageCode: workspace.baseLanguageCode,
              deletedAt: null,
              ...topicFilter
            }
          })
    ]);
    const selected = selectTrainingWords(
      userWords,
      globalWords,
      input.count,
      input.source,
      this.random
    );
    if (selected.length < input.count) {
      throw unprocessable(
        'NOT_ENOUGH_WORDS',
        'Not enough eligible words for requested training session',
        {
          requestedCount: input.count,
          availableCount: selected.length
        }
      );
    }
    const session = await this.db.$transaction(async (tx) => {
      const created = await tx.trainingSession.create({
        data: {
          userId,
          workspaceId,
          count: input.count,
          source: input.source,
          expiresAt: addDays(new Date(), 1)
        }
      });
      await tx.trainingSessionItem.createMany({
        data: selected.map((word, index) => ({
          sessionId: created.id,
          vocabularyEntryId: word.id,
          position: index,
          term: word.term,
          targetDefinition: word.targetDefinition,
          baseMeaning: word.baseMeaning,
          exampleTarget: word.exampleTarget,
          exampleBase: word.exampleBase,
          metadata: word.metadata as Prisma.InputJsonValue | undefined
        }))
      });
      await tx.userWordProgress.createMany({
        data: selected.map((word) => ({
          userId,
          workspaceId,
          vocabularyEntryId: word.id
        })),
        skipDuplicates: true
      });
      return tx.trainingSession.findUniqueOrThrow({
        where: { id: created.id },
        include: { items: { orderBy: { position: 'asc' } } }
      });
    });
    return publicTrainingSession(session);
  }

  async get(userId: string, workspaceId: string, sessionId: string) {
    const session = await this.findSession(userId, workspaceId, sessionId, true);
    return publicTrainingSession(session);
  }

  async complete(userId: string, workspaceId: string, sessionId: string) {
    await this.findSession(userId, workspaceId, sessionId);
    const session = await this.db.trainingSession.update({
      where: { id: sessionId },
      data: { status: 'COMPLETED', completedAt: new Date() },
      include: { items: { orderBy: { position: 'asc' } } }
    });
    return publicTrainingSession(session);
  }

  async findSession(
    userId: string,
    workspaceId: string,
    sessionId: string,
    includeItems = false
  ): Promise<TrainingSession & { items?: TrainingSessionItem[] }> {
    await assertWorkspace(this.db, userId, workspaceId);
    const session = await this.db.trainingSession.findFirst({
      where: { id: sessionId, userId, workspaceId },
      include: includeItems ? { items: { orderBy: { position: 'asc' } } } : undefined
    });
    if (!session) {
      throw notFound('TRAINING_SESSION_NOT_FOUND', 'Training session not found');
    }
    if (session.status === 'ACTIVE' && session.expiresAt <= new Date()) {
      await this.db.trainingSession.update({
        where: { id: session.id },
        data: { status: 'EXPIRED' }
      });
      throw conflict('TRAINING_SESSION_EXPIRED', 'Training session expired');
    }
    return session;
  }
}

export function selectTrainingWords(
  userWords: VocabularyEntry[],
  globalWords: VocabularyEntry[],
  count: number,
  source: 'USER' | 'GLOBAL' | 'MIXED',
  random: RandomProvider
): VocabularyEntry[] {
  if (source === 'USER') {
    return shuffle(userWords, random).slice(0, count);
  }
  if (source === 'GLOBAL') {
    return shuffle(globalWords, random).slice(0, count);
  }
  const users = shuffle(userWords, random);
  const globals = shuffle(globalWords, random);
  const targetUser = Math.floor(count / 2);
  const targetGlobal = count - targetUser;
  const selected = [...users.slice(0, targetUser), ...globals.slice(0, targetGlobal)];
  if (selected.length < count) {
    const selectedIds = new Set(selected.map((word) => word.id));
    const leftovers = [...users, ...globals].filter((word) => !selectedIds.has(word.id));
    selected.push(...leftovers.slice(0, count - selected.length));
  }
  const unique = new Map(selected.map((word) => [word.id, word]));
  return shuffle([...unique.values()], random).slice(0, count);
}
