import 'dotenv/config';
import { createHash } from 'node:crypto';
import { createPrisma } from '../src/infrastructure/prisma.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { normalizeEmail, normalizeTerm } from '../src/shared/normalize.js';

const databaseUrl = process.env.DATABASE_URL;
const email = process.argv[2];

if (!databaseUrl || !email) {
  throw new Error('Usage: npm run seed:demo-dashboard -- user@example.com');
}

const db = createPrisma(databaseUrl);
const normalizedEmail = normalizeEmail(email);
const seedMarker = 'dashboard-demo-v1';
const dayMs = 86_400_000;
const now = new Date();
const today = new Date(now);
today.setUTCHours(10, 0, 0, 0);

const demoWords = [
  ['accomplish', 'успешно выполнить или достичь цели', 'достигать', 'verb'],
  ['curious', 'eager to know or learn something', 'любознательный', 'adjective'],
  ['improve', 'to make or become better', 'улучшать', 'verb'],
  ['reliable', 'consistently good and trustworthy', 'надёжный', 'adjective'],
  ['challenge', 'a difficult task that tests ability', 'испытание', 'noun'],
  ['opportunity', 'a favorable time or situation', 'возможность', 'noun'],
  ['confident', 'feeling sure about your abilities', 'уверенный', 'adjective'],
  ['schedule', 'a plan of activities and times', 'расписание', 'noun'],
  ['achieve', 'to successfully reach a goal', 'достигать', 'verb'],
  ['focus', 'to direct attention toward something', 'сосредоточиться', 'verb'],
  ['progress', 'movement toward a better state', 'прогресс', 'noun'],
  ['habit', 'something done regularly', 'привычка', 'noun'],
  ['practice', 'repeated exercise to improve a skill', 'практика', 'noun'],
  ['remember', 'to keep something in your memory', 'помнить', 'verb'],
  ['explain', 'to make an idea clear', 'объяснять', 'verb'],
  ['discover', 'to find something for the first time', 'обнаруживать', 'verb'],
  ['patient', 'able to wait without becoming annoyed', 'терпеливый', 'adjective'],
  ['fluent', 'able to speak smoothly and easily', 'беглый', 'adjective']
] as const;

try {
  const user = await db.user.findUnique({
    where: { normalizedEmail },
    include: {
      workspaces: {
        where: { deletedAt: null },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }]
      }
    }
  });
  if (!user) {
    throw new Error(`User ${normalizedEmail} was not found`);
  }
  const workspace =
    user.workspaces.find(
      (candidate) => candidate.learningLanguageCode === 'en' && candidate.baseLanguageCode === 'ru'
    ) ?? user.workspaces[0];
  if (!workspace) {
    throw new Error(`User ${normalizedEmail} has no active workspace`);
  }

  const wordIds: string[] = [];
  await db.$transaction(
    async (tx) => {
      for (const [
        index,
        [term, targetDefinition, baseMeaning, partOfSpeech]
      ] of demoWords.entries()) {
        const id = deterministicUuid(`${normalizedEmail}:${seedMarker}:word:${term}`);
        const createdAt = daysAgo(index % 7, 8 + (index % 3));
        const metadata = { seedMarker } satisfies Prisma.InputJsonObject;
        const data = {
          scope: 'USER' as const,
          ownerUserId: user.id,
          workspaceId: workspace.id,
          learningLanguageCode: workspace.learningLanguageCode,
          baseLanguageCode: workspace.baseLanguageCode,
          term,
          normalizedTerm: normalizeTerm(term),
          targetDefinition,
          baseMeaning,
          exampleTarget: `I use “${term}” while practicing English.`,
          exampleBase: `Я использую слово «${baseMeaning}» во время практики английского.`,
          partOfSpeech,
          notes: 'Demo data for the dashboard',
          metadata,
          deletedAt: null,
          createdAt
        };
        await tx.vocabularyEntry.upsert({
          where: { id },
          update: data,
          create: { id, ...data }
        });
        wordIds.push(id);

        const state = progressState(index);
        const isDue = index < 8;
        await tx.userWordProgress.upsert({
          where: {
            userId_workspaceId_vocabularyEntryId: {
              userId: user.id,
              workspaceId: workspace.id,
              vocabularyEntryId: id
            }
          },
          update: {
            state,
            dueAt: isDue
              ? new Date(now.getTime() - (index + 1) * 3_600_000)
              : daysFromNow(2 + index),
            lastReviewedAt: state === 'NEW' ? null : daysAgo(index % 6, 16),
            difficulty: 2.1 + (index % 4) * 0.35,
            stability: 3 + index * 0.8,
            scheduledDays: state === 'MASTERED' ? 30 : 2 + (index % 8),
            reps: state === 'NEW' ? 0 : 2 + (index % 9),
            lapses: index % 5 === 0 ? 1 : 0,
            masteryScore: masteryScore(state)
          },
          create: {
            userId: user.id,
            workspaceId: workspace.id,
            vocabularyEntryId: id,
            state,
            dueAt: isDue
              ? new Date(now.getTime() - (index + 1) * 3_600_000)
              : daysFromNow(2 + index),
            lastReviewedAt: state === 'NEW' ? null : daysAgo(index % 6, 16),
            difficulty: 2.1 + (index % 4) * 0.35,
            stability: 3 + index * 0.8,
            scheduledDays: state === 'MASTERED' ? 30 : 2 + (index % 8),
            reps: state === 'NEW' ? 0 : 2 + (index % 9),
            lapses: index % 5 === 0 ? 1 : 0,
            masteryScore: masteryScore(state),
            createdAt
          }
        });
      }

      for (let day = 6; day >= 0; day -= 1) {
        const sessionId = deterministicUuid(`${normalizedEmail}:${seedMarker}:session:${day}`);
        const roundId = deterministicUuid(`${normalizedEmail}:${seedMarker}:round:${day}`);
        const sessionCreatedAt = daysAgo(day, 14);
        const completedAt = daysAgo(day, 14, 12);
        await tx.trainingSession.upsert({
          where: { id: sessionId },
          update: {
            status: 'COMPLETED',
            completedAt,
            expiresAt: new Date(completedAt.getTime() + dayMs),
            createdAt: sessionCreatedAt
          },
          create: {
            id: sessionId,
            userId: user.id,
            workspaceId: workspace.id,
            source: 'USER',
            count: 10,
            status: 'COMPLETED',
            expiresAt: new Date(completedAt.getTime() + dayMs),
            completedAt,
            createdAt: sessionCreatedAt
          }
        });
        await tx.gameRound.upsert({
          where: { id: roundId },
          update: {
            status: 'COMPLETED',
            payload: { seedMarker, cards: [] },
            result: { seedMarker, correct: 3, incorrect: 1 },
            score: 3,
            startedAt: sessionCreatedAt,
            completedAt,
            expiresAt: new Date(completedAt.getTime() + dayMs),
            createdAt: sessionCreatedAt
          },
          create: {
            id: roundId,
            userId: user.id,
            workspaceId: workspace.id,
            sessionId,
            gameType: ['FLASHCARDS', 'MEMORY', 'QUIZ', 'MATCHING'][day % 4] as
              'FLASHCARDS' | 'MEMORY' | 'QUIZ' | 'MATCHING',
            status: 'COMPLETED',
            payload: { seedMarker, cards: [] },
            result: { seedMarker, correct: 3, incorrect: 1 },
            score: 3,
            startedAt: sessionCreatedAt,
            completedAt,
            expiresAt: new Date(completedAt.getTime() + dayMs),
            createdAt: sessionCreatedAt
          }
        });

        for (let attemptIndex = 0; attemptIndex < 4; attemptIndex += 1) {
          const correct = (day + attemptIndex) % 5 !== 0;
          await tx.gameAttempt.upsert({
            where: {
              roundId_answerKey: {
                roundId,
                answerKey: `${seedMarker}-${attemptIndex}`
              }
            },
            update: {
              correct,
              answer: { seedMarker, value: correct ? 'correct' : 'incorrect' },
              result: { seedMarker, correct },
              createdAt: new Date(sessionCreatedAt.getTime() + attemptIndex * 60_000)
            },
            create: {
              id: deterministicUuid(
                `${normalizedEmail}:${seedMarker}:game-attempt:${day}:${attemptIndex}`
              ),
              roundId,
              userId: user.id,
              workspaceId: workspace.id,
              vocabularyEntryId: wordIds[(day * 4 + attemptIndex) % wordIds.length],
              answerKey: `${seedMarker}-${attemptIndex}`,
              answer: { seedMarker, value: correct ? 'correct' : 'incorrect' },
              result: { seedMarker, correct },
              correct,
              createdAt: new Date(sessionCreatedAt.getTime() + attemptIndex * 60_000)
            }
          });
        }

        for (let reviewIndex = 0; reviewIndex < 3; reviewIndex += 1) {
          const correct = (day * 3 + reviewIndex) % 6 !== 0;
          const state = correct ? 'REVIEW' : 'LEARNING';
          await tx.reviewAttempt.upsert({
            where: {
              id: deterministicUuid(`${normalizedEmail}:${seedMarker}:review:${day}:${reviewIndex}`)
            },
            update: {
              rating: correct ? 'GOOD' : 'AGAIN',
              isCorrect: correct,
              previousState: { state: 'LEARNING', seedMarker },
              nextState: { state, seedMarker },
              createdAt: daysAgo(day, 15, reviewIndex * 8)
            },
            create: {
              id: deterministicUuid(
                `${normalizedEmail}:${seedMarker}:review:${day}:${reviewIndex}`
              ),
              userId: user.id,
              workspaceId: workspace.id,
              vocabularyEntryId: wordIds[(day * 3 + reviewIndex) % wordIds.length],
              gameRoundId: roundId,
              rating: correct ? 'GOOD' : 'AGAIN',
              isCorrect: correct,
              previousState: { state: 'LEARNING', seedMarker },
              nextState: { state, seedMarker },
              createdAt: daysAgo(day, 15, reviewIndex * 8)
            }
          });
        }
      }
    },
    { timeout: 30_000 }
  );

  const [personalWords, reviews, completedGames] = await Promise.all([
    db.vocabularyEntry.count({
      where: { ownerUserId: user.id, workspaceId: workspace.id, scope: 'USER', deletedAt: null }
    }),
    db.reviewAttempt.count({ where: { userId: user.id, workspaceId: workspace.id } }),
    db.gameRound.count({
      where: { userId: user.id, workspaceId: workspace.id, status: 'COMPLETED' }
    })
  ]);
  console.log(
    JSON.stringify({
      ok: true,
      email: user.email,
      workspace: `${workspace.learningLanguageCode}->${workspace.baseLanguageCode}`,
      personalWords,
      reviews,
      completedGames
    })
  );
} finally {
  await db.$disconnect();
}

function deterministicUuid(value: string): string {
  const hex = createHash('sha256').update(value).digest('hex').slice(0, 32).split('');
  hex[12] = '4';
  hex[16] = ((Number.parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16);
  const joined = hex.join('');
  return `${joined.slice(0, 8)}-${joined.slice(8, 12)}-${joined.slice(12, 16)}-${joined.slice(16, 20)}-${joined.slice(20)}`;
}

function daysAgo(days: number, hour: number, minute = 0): Date {
  const value = new Date(today.getTime() - days * dayMs);
  value.setUTCHours(hour, minute, 0, 0);
  return value;
}

function daysFromNow(days: number): Date {
  return new Date(now.getTime() + days * dayMs);
}

function progressState(index: number): 'NEW' | 'LEARNING' | 'REVIEW' | 'MASTERED' | 'DIFFICULT' {
  if (index === 0) return 'NEW';
  if (index <= 4) return 'LEARNING';
  if (index <= 10) return 'REVIEW';
  if (index <= 14) return 'MASTERED';
  return 'DIFFICULT';
}

function masteryScore(state: ReturnType<typeof progressState>): number {
  if (state === 'MASTERED') return 0.92;
  if (state === 'REVIEW') return 0.68;
  if (state === 'LEARNING') return 0.38;
  if (state === 'DIFFICULT') return 0.24;
  return 0.05;
}
