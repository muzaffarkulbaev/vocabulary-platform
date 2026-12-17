import type {
  Prisma,
  PrismaClient,
  UserWordProgress,
  VocabularyEntry,
  Workspace
} from '../generated/prisma/client.js';
import type { ReviewRating, ReviewScheduler } from '../domain/reviewScheduler.js';
import { DeterministicReviewScheduler } from '../domain/reviewScheduler.js';
import { notFound, unprocessable } from '../shared/errors.js';
import { paginationMeta, type Pagination } from '../shared/pagination.js';
import { assertWorkspace } from './workspaceService.js';
import { publicProgress, publicWord } from './serializers.js';

type Db = PrismaClient | Prisma.TransactionClient;

export class ReviewService {
  constructor(
    private readonly db: PrismaClient,
    private readonly scheduler: ReviewScheduler = new DeterministicReviewScheduler()
  ) {}

  async due(userId: string, workspaceId: string, query: Pagination) {
    await assertWorkspace(this.db, userId, workspaceId);
    const where: Prisma.UserWordProgressWhereInput = {
      userId,
      workspaceId,
      dueAt: { lte: new Date() },
      vocabularyEntry: { deletedAt: null }
    };
    const [total, progress] = await Promise.all([
      this.db.userWordProgress.count({ where }),
      this.db.userWordProgress.findMany({
        where,
        include: { vocabularyEntry: { include: { topic: true } } },
        orderBy: [{ dueAt: 'asc' }],
        skip: query.offset,
        take: query.limit
      })
    ]);
    return {
      data: progress.map((item) =>
        publicWord({ ...item.vocabularyEntry, topic: item.vocabularyEntry.topic, progress: item })
      ),
      meta: paginationMeta(query, total)
    };
  }

  async rate(userId: string, workspaceId: string, wordId: string, rating: ReviewRating) {
    const workspace = await assertWorkspace(this.db, userId, workspaceId);
    const result = await this.db.$transaction((tx) =>
      rateWordInTransaction(tx, this.scheduler, userId, workspace, wordId, rating)
    );
    return {
      progress: publicProgress(result.progress),
      reviewAttemptId: result.reviewAttemptId
    };
  }
}

export async function findAccessibleWord(
  db: Db,
  userId: string,
  workspace: Workspace,
  wordId: string,
  options: { requireTargetDefinition?: boolean } = {}
): Promise<VocabularyEntry> {
  const word = await db.vocabularyEntry.findFirst({
    where: {
      id: wordId,
      deletedAt: null,
      OR: [
        { scope: 'USER', ownerUserId: userId, workspaceId: workspace.id },
        {
          scope: 'GLOBAL',
          learningLanguageCode: workspace.learningLanguageCode,
          baseLanguageCode: workspace.baseLanguageCode
        }
      ]
    }
  });
  if (!word) {
    throw notFound('WORD_NOT_FOUND', 'Word not found');
  }
  if (options.requireTargetDefinition && !word.targetDefinition) {
    throw unprocessable('WORD_NOT_ELIGIBLE_FOR_QUIZ', 'Word does not have targetDefinition');
  }
  return word;
}

export async function rateWordInTransaction(
  tx: Db,
  scheduler: ReviewScheduler,
  userId: string,
  workspace: Workspace,
  wordId: string,
  rating: ReviewRating,
  gameRoundId?: string
): Promise<{ progress: UserWordProgress; reviewAttemptId: string }> {
  const word = await findAccessibleWord(tx, userId, workspace, wordId);
  const previous = await tx.userWordProgress.findUnique({
    where: {
      userId_workspaceId_vocabularyEntryId: {
        userId,
        workspaceId: workspace.id,
        vocabularyEntryId: word.id
      }
    }
  });
  const next = scheduler.schedule(previous, rating, new Date());
  const progress = await tx.userWordProgress.upsert({
    where: {
      userId_workspaceId_vocabularyEntryId: {
        userId,
        workspaceId: workspace.id,
        vocabularyEntryId: word.id
      }
    },
    update: next,
    create: {
      userId,
      workspaceId: workspace.id,
      vocabularyEntryId: word.id,
      ...next
    }
  });
  const attempt = await tx.reviewAttempt.create({
    data: {
      userId,
      workspaceId: workspace.id,
      vocabularyEntryId: word.id,
      gameRoundId,
      rating,
      isCorrect: rating !== 'AGAIN',
      previousState: previous ? (previous as unknown as Prisma.InputJsonValue) : undefined,
      nextState: next as unknown as Prisma.InputJsonValue
    }
  });
  return { progress, reviewAttemptId: attempt.id };
}
