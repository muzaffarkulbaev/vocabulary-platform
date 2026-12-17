import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { dayKey, dayKeysEndingToday, toIso } from '../shared/time.js';
import { assertWorkspace } from './workspaceService.js';

export class StatisticsService {
  constructor(private readonly db: PrismaClient) {}

  async overview(userId: string, workspaceId: string) {
    const workspace = await assertWorkspace(this.db, userId, workspaceId);
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    const timezone = user.timezone || 'UTC';
    const now = new Date();
    const today = dayKey(now, timezone);
    const last7 = new Set(dayKeysEndingToday(7, timezone, now));
    const last30Start = new Date(now.getTime() - 31 * 86400 * 1000);
    const [
      personalWordsTotal,
      globalWordsAvailable,
      progressByState,
      dueNow,
      wordsLast31,
      reviewsLast31,
      gameRoundsLast31
    ] = await Promise.all([
      this.db.vocabularyEntry.count({
        where: { scope: 'USER', ownerUserId: userId, workspaceId, deletedAt: null }
      }),
      this.db.vocabularyEntry.count({
        where: {
          scope: 'GLOBAL',
          learningLanguageCode: workspace.learningLanguageCode,
          baseLanguageCode: workspace.baseLanguageCode,
          deletedAt: null
        }
      }),
      this.db.userWordProgress.groupBy({
        by: ['state'],
        where: { userId, workspaceId },
        _count: { state: true }
      }),
      this.db.userWordProgress.count({ where: { userId, workspaceId, dueAt: { lte: now } } }),
      this.db.vocabularyEntry.findMany({
        where: {
          scope: 'USER',
          ownerUserId: userId,
          workspaceId,
          createdAt: { gte: last30Start }
        },
        select: { createdAt: true }
      }),
      this.db.reviewAttempt.findMany({
        where: { userId, workspaceId, createdAt: { gte: last30Start } },
        select: { createdAt: true, isCorrect: true }
      }),
      this.db.gameRound.findMany({
        where: { userId, workspaceId, createdAt: { gte: last30Start } },
        select: { status: true, startedAt: true, completedAt: true, createdAt: true }
      })
    ]);

    const stateCounts = Object.fromEntries(
      progressByState.map((row) => [row.state, row._count.state])
    );
    const addedToday = wordsLast31.filter(
      (word) => dayKey(word.createdAt, timezone) === today
    ).length;
    const addedLast7Days = wordsLast31.filter((word) =>
      last7.has(dayKey(word.createdAt, timezone))
    ).length;
    const reviewsToday = reviewsLast31.filter(
      (review) => dayKey(review.createdAt, timezone) === today
    ).length;
    const reviewAttemptsWithCorrectness = reviewsLast31.filter(
      (review) => review.isCorrect !== null
    );
    const reviewAccuracy =
      reviewAttemptsWithCorrectness.length === 0
        ? null
        : reviewAttemptsWithCorrectness.filter((review) => review.isCorrect).length /
          reviewAttemptsWithCorrectness.length;
    const activityDays = new Set([
      ...reviewsLast31.map((review) => dayKey(review.createdAt, timezone)),
      ...gameRoundsLast31
        .filter((round) => round.status === 'COMPLETED')
        .map((round) => dayKey(round.completedAt ?? round.createdAt, timezone))
    ]);
    const currentStreak = calculateCurrentStreak(activityDays, timezone, now);
    const learningTimeTodaySeconds = gameRoundsLast31
      .filter((round) => round.completedAt && dayKey(round.completedAt, timezone) === today)
      .reduce(
        (total, round) =>
          total +
          Math.max(
            0,
            Math.floor(((round.completedAt as Date).getTime() - round.startedAt.getTime()) / 1000)
          ),
        0
      );

    return {
      workspaceId,
      personalWordsTotal,
      globalWordsAvailable,
      addedToday,
      addedLast7Days,
      reviewsToday,
      dueNow,
      newCount: stateCounts.NEW ?? 0,
      learningCount: stateCounts.LEARNING ?? 0,
      masteredCount: stateCounts.MASTERED ?? 0,
      difficultCount: stateCounts.DIFFICULT ?? 0,
      reviewAccuracy,
      currentStreak,
      learningTimeTodaySeconds
    };
  }

  async daily(userId: string, workspaceId: string, range: '7d' | '30d') {
    await assertWorkspace(this.db, userId, workspaceId);
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    const timezone = user.timezone || 'UTC';
    const days = range === '7d' ? 7 : 30;
    const keys = dayKeysEndingToday(days, timezone);
    const start = new Date(Date.now() - (days + 2) * 86400 * 1000);
    const [words, reviews, attempts, games] = await Promise.all([
      this.db.vocabularyEntry.findMany({
        where: { scope: 'USER', ownerUserId: userId, workspaceId, createdAt: { gte: start } },
        select: { createdAt: true }
      }),
      this.db.reviewAttempt.findMany({
        where: { userId, workspaceId, createdAt: { gte: start } },
        select: { createdAt: true }
      }),
      this.db.gameAttempt.findMany({
        where: { userId, workspaceId, createdAt: { gte: start } },
        select: { createdAt: true, correct: true }
      }),
      this.db.gameRound.findMany({
        where: { userId, workspaceId, status: 'COMPLETED', completedAt: { gte: start } },
        select: { completedAt: true }
      })
    ]);
    return keys.map((date) => ({
      date,
      addedWords: words.filter((word) => dayKey(word.createdAt, timezone) === date).length,
      reviews: reviews.filter((review) => dayKey(review.createdAt, timezone) === date).length,
      correctAnswers: attempts.filter(
        (attempt) => attempt.correct === true && dayKey(attempt.createdAt, timezone) === date
      ).length,
      incorrectAnswers: attempts.filter(
        (attempt) => attempt.correct === false && dayKey(attempt.createdAt, timezone) === date
      ).length,
      completedGames: games.filter(
        (game) => game.completedAt && dayKey(game.completedAt, timezone) === date
      ).length
    }));
  }

  async games(userId: string, workspaceId: string, query: { from?: Date; to?: Date }) {
    await assertWorkspace(this.db, userId, workspaceId);
    const where: Prisma.GameRoundWhereInput = {
      userId,
      workspaceId,
      status: 'COMPLETED',
      ...(query.from || query.to
        ? {
            completedAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {})
            }
          }
        : {})
    };
    const rounds = await this.db.gameRound.findMany({ where, orderBy: { completedAt: 'desc' } });
    const byType = rounds.reduce<Record<string, { completed: number; score: number }>>(
      (accumulator, round) => {
        accumulator[round.gameType] ??= { completed: 0, score: 0 };
        accumulator[round.gameType].completed += 1;
        accumulator[round.gameType].score += round.score;
        return accumulator;
      },
      {}
    );
    return {
      totalCompleted: rounds.length,
      byType,
      rounds: rounds.map((round) => ({
        id: round.id,
        gameType: round.gameType,
        score: round.score,
        completedAt: round.completedAt ? toIso(round.completedAt) : null,
        result: round.result
      }))
    };
  }

  async summary(userId: string) {
    const workspaces = await this.db.workspace.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }]
    });
    return Promise.all(
      workspaces.map(async (workspace) => ({
        workspaceId: workspace.id,
        learningLanguageCode: workspace.learningLanguageCode,
        baseLanguageCode: workspace.baseLanguageCode,
        isDefault: workspace.isDefault,
        overview: await this.overview(userId, workspace.id)
      }))
    );
  }
}

function calculateCurrentStreak(activityDays: Set<string>, timezone: string, now: Date): number {
  let streak = 0;
  let cursor = new Date(`${dayKey(now, timezone)}T12:00:00.000Z`);
  while (activityDays.has(dayKey(cursor, timezone))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86400 * 1000);
  }
  return streak;
}
