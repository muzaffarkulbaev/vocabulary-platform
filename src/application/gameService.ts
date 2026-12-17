import type {
  GameAttempt,
  GameRound,
  Prisma,
  PrismaClient,
  TrainingSessionItem,
  Workspace
} from '../generated/prisma/client.js';
import type { RandomProvider } from '../domain/random.js';
import type { ReviewScheduler } from '../domain/reviewScheduler.js';
import { MathRandomProvider, shuffle } from '../domain/random.js';
import { DeterministicReviewScheduler } from '../domain/reviewScheduler.js';
import { conflict, notFound, unprocessable } from '../shared/errors.js';
import { randomOpaqueId } from '../shared/normalize.js';
import { addDays } from '../shared/time.js';
import { publicGameRound } from './serializers.js';
import { rateWordInTransaction } from './reviewService.js';
import { assertWorkspace } from './workspaceService.js';

type GameType = 'FLASHCARDS' | 'MEMORY' | 'QUIZ' | 'MATCHING';

type FlashPayload = {
  cards: Array<{
    cardId: string;
    itemId: string;
    vocabularyEntryId: string;
    front: { term: string; targetDefinition: string | null };
    back: {
      baseMeaning: string;
      exampleTarget: string | null;
      exampleBase: string | null;
      metadata: unknown;
    };
    answered: boolean;
  }>;
};

type MemoryPayload = {
  cards: Array<{
    cardId: string;
    itemId: string;
    side: 'TERM' | 'MEANING';
    value: string;
    matched: boolean;
  }>;
};

type QuizPayload = {
  questions: Array<{
    questionId: string;
    itemId: string;
    vocabularyEntryId: string;
    term: string;
    options: Array<{ optionId: string; value: string }>;
    correctOptionId: string;
    answered: boolean;
  }>;
};

type MatchingPayload = {
  left: Array<{ id: string; itemId: string; value: string; found: boolean }>;
  right: Array<{ id: string; itemId: string; value: string; found: boolean }>;
};

type AnyPayload = FlashPayload | MemoryPayload | QuizPayload | MatchingPayload;

export class GameService {
  constructor(
    private readonly db: PrismaClient,
    private readonly random: RandomProvider = new MathRandomProvider(),
    private readonly scheduler: ReviewScheduler = new DeterministicReviewScheduler()
  ) {}

  async start(userId: string, workspaceId: string, sessionId: string, gameType: GameType) {
    await assertWorkspace(this.db, userId, workspaceId);
    const session = await this.db.trainingSession.findFirst({
      where: { id: sessionId, userId, workspaceId },
      include: { items: { orderBy: { position: 'asc' } } }
    });
    if (!session) {
      throw notFound('TRAINING_SESSION_NOT_FOUND', 'Training session not found');
    }
    if (session.status !== 'ACTIVE' || session.expiresAt <= new Date()) {
      throw conflict('TRAINING_SESSION_NOT_ACTIVE', 'Training session is not active');
    }
    const payload = this.buildPayload(gameType, session.items);
    const round = await this.db.gameRound.create({
      data: {
        userId,
        workspaceId,
        sessionId,
        gameType,
        payload: payload as Prisma.InputJsonValue,
        expiresAt: addDays(new Date(), 1)
      }
    });
    return publicGameRound(round, sanitizePayload(gameType, payload));
  }

  async get(userId: string, workspaceId: string, roundId: string) {
    const round = await this.findRound(userId, workspaceId, roundId);
    return publicGameRound(
      round,
      sanitizePayload(round.gameType as GameType, round.payload as AnyPayload)
    );
  }

  async answer(userId: string, workspaceId: string, roundId: string, input: unknown) {
    const workspace = await assertWorkspace(this.db, userId, workspaceId);
    const round = await this.findRound(userId, workspaceId, roundId);
    if (round.status !== 'ACTIVE' || round.expiresAt <= new Date()) {
      throw conflict('GAME_ROUND_NOT_ACTIVE', 'Game round is not active');
    }
    if (round.gameType === 'FLASHCARDS') {
      return this.answerFlashcard(workspace, round, input);
    }
    if (round.gameType === 'MEMORY') {
      return this.answerMemory(round, input);
    }
    if (round.gameType === 'QUIZ') {
      return this.answerQuiz(round, input);
    }
    return this.answerMatching(round, input);
  }

  async complete(userId: string, workspaceId: string, roundId: string) {
    const round = await this.findRound(userId, workspaceId, roundId);
    if (round.status !== 'ACTIVE') {
      return publicGameRound(
        round,
        sanitizePayload(round.gameType as GameType, round.payload as AnyPayload)
      );
    }
    const attempts = await this.db.gameAttempt.findMany({ where: { roundId } });
    const correct = attempts.filter((attempt) => attempt.correct === true).length;
    const incorrect = attempts.filter((attempt) => attempt.correct === false).length;
    const completed = await this.db.gameRound.update({
      where: { id: round.id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        score: correct,
        result: {
          attempts: attempts.length,
          correctCount: correct,
          incorrectCount: incorrect
        }
      }
    });
    return publicGameRound(
      completed,
      sanitizePayload(completed.gameType as GameType, completed.payload as AnyPayload)
    );
  }

  private buildPayload(gameType: GameType, items: TrainingSessionItem[]): AnyPayload {
    if (gameType === 'FLASHCARDS') {
      return buildFlashcardsPayload(items, this.random);
    }
    if (gameType === 'MEMORY') {
      const selected = shuffle(items, this.random).slice(0, 8);
      return {
        cards: shuffle(
          selected.flatMap((item) => [
            {
              cardId: randomOpaqueId(),
              itemId: item.id,
              side: 'TERM' as const,
              value: item.term,
              matched: false
            },
            {
              cardId: randomOpaqueId(),
              itemId: item.id,
              side: 'MEANING' as const,
              value: item.baseMeaning,
              matched: false
            }
          ]),
          this.random
        )
      };
    }
    if (gameType === 'QUIZ') {
      return buildQuizPayload(items, this.random);
    }
    const selected = shuffle(items, this.random).slice(0, 10);
    return {
      left: shuffle(
        selected.map((item) => ({
          id: randomOpaqueId(),
          itemId: item.id,
          value: item.term,
          found: false
        })),
        this.random
      ),
      right: shuffle(
        selected.map((item) => ({
          id: randomOpaqueId(),
          itemId: item.id,
          value: item.baseMeaning,
          found: false
        })),
        this.random
      )
    };
  }

  private async answerFlashcard(workspace: Workspace, round: GameRound, input: unknown) {
    const payload = round.payload as FlashPayload;
    const body = input as { cardId?: string; rating?: string };
    const rating = body.rating;
    if (!body.cardId || !isReviewRating(rating)) {
      throw unprocessable('INVALID_FLASHCARD_ANSWER', 'cardId and rating are required');
    }
    const existing = await this.findExistingAttempt(round.id, body.cardId);
    if (existing) {
      return existing.result;
    }
    const card = payload.cards.find((item) => item.cardId === body.cardId);
    if (!card) {
      throw notFound('FLASHCARD_NOT_FOUND', 'Flashcard not found');
    }
    if (card.answered) {
      throw conflict('FLASHCARD_ALREADY_RATED', 'Flashcard was already rated');
    }
    const result = await this.db.$transaction(async (tx) => {
      await rateWordInTransaction(
        tx,
        this.scheduler,
        round.userId,
        workspace,
        card.vocabularyEntryId,
        rating,
        round.id
      );
      card.answered = true;
      await tx.gameRound.update({
        where: { id: round.id },
        data: {
          payload: payload as Prisma.InputJsonValue,
          score: payload.cards.filter((item) => item.answered).length
        }
      });
      const gameAttempt = await tx.gameAttempt.create({
        data: {
          roundId: round.id,
          userId: round.userId,
          workspaceId: round.workspaceId,
          vocabularyEntryId: card.vocabularyEntryId,
          answerKey: card.cardId,
          answer: { rating },
          result: { cardId: card.cardId, rating, accepted: true },
          correct: rating !== 'AGAIN'
        }
      });
      return gameAttempt.result;
    });
    return result;
  }

  private async answerMemory(round: GameRound, input: unknown) {
    const payload = round.payload as MemoryPayload;
    const body = input as { cardIds?: string[] };
    if (
      !Array.isArray(body.cardIds) ||
      body.cardIds.length !== 2 ||
      body.cardIds[0] === body.cardIds[1]
    ) {
      throw unprocessable('INVALID_MEMORY_ANSWER', 'Two distinct cardIds are required');
    }
    const key = [...body.cardIds].sort().join(':');
    const existing = await this.findExistingAttempt(round.id, key);
    if (existing) {
      return existing.result;
    }
    const first = payload.cards.find((card) => card.cardId === body.cardIds?.[0]);
    const second = payload.cards.find((card) => card.cardId === body.cardIds?.[1]);
    if (!first || !second) {
      throw notFound('MEMORY_CARD_NOT_FOUND', 'Memory card not found');
    }
    if (first.matched || second.matched) {
      throw conflict('MEMORY_CARD_ALREADY_MATCHED', 'Matched cards cannot be answered again');
    }
    const correct = first.itemId === second.itemId && first.side !== second.side;
    if (correct) {
      first.matched = true;
      second.matched = true;
    }
    const result = {
      correct,
      cardIds: body.cardIds,
      matchedPairs: new Set(payload.cards.filter((card) => card.matched).map((card) => card.itemId))
        .size
    };
    await this.saveGameAnswer(round, key, body, result, correct, payload);
    return result;
  }

  private async answerQuiz(round: GameRound, input: unknown) {
    const payload = round.payload as QuizPayload;
    const body = input as { questionId?: string; optionId?: string };
    if (!body.questionId || !body.optionId) {
      throw unprocessable('INVALID_QUIZ_ANSWER', 'questionId and optionId are required');
    }
    const existing = await this.findExistingAttempt(round.id, body.questionId);
    if (existing) {
      return existing.result;
    }
    const question = payload.questions.find((item) => item.questionId === body.questionId);
    if (!question) {
      throw notFound('QUIZ_QUESTION_NOT_FOUND', 'Quiz question not found');
    }
    if (question.answered) {
      throw conflict('QUIZ_QUESTION_ALREADY_ANSWERED', 'Quiz question was already answered');
    }
    const selected = question.options.find((option) => option.optionId === body.optionId);
    if (!selected) {
      throw notFound('QUIZ_OPTION_NOT_FOUND', 'Quiz option not found');
    }
    question.answered = true;
    const correct = question.correctOptionId === selected.optionId;
    const correctOption = question.options.find(
      (option) => option.optionId === question.correctOptionId
    );
    const result = {
      correct,
      questionId: question.questionId,
      selectedOptionId: selected.optionId,
      correctOption
    };
    await this.saveGameAnswer(
      round,
      question.questionId,
      body,
      result,
      correct,
      payload,
      question.vocabularyEntryId
    );
    return result;
  }

  private async answerMatching(round: GameRound, input: unknown) {
    const payload = round.payload as MatchingPayload;
    const body = input as { leftId?: string; rightId?: string };
    if (!body.leftId || !body.rightId) {
      throw unprocessable('INVALID_MATCHING_ANSWER', 'leftId and rightId are required');
    }
    const key = `${body.leftId}:${body.rightId}`;
    const existing = await this.findExistingAttempt(round.id, key);
    if (existing) {
      return existing.result;
    }
    const left = payload.left.find((item) => item.id === body.leftId);
    const right = payload.right.find((item) => item.id === body.rightId);
    if (!left || !right) {
      throw notFound('MATCHING_ITEM_NOT_FOUND', 'Matching item not found');
    }
    if (left.found || right.found) {
      throw conflict('MATCHING_PAIR_ALREADY_FOUND', 'Found pairs cannot be answered again');
    }
    const correct = left.itemId === right.itemId;
    if (correct) {
      left.found = true;
      right.found = true;
    }
    const result = {
      correct,
      leftId: left.id,
      rightId: right.id,
      foundPairs: payload.left.filter((item) => item.found).length
    };
    await this.saveGameAnswer(round, key, body, result, correct, payload);
    return result;
  }

  private async saveGameAnswer(
    round: GameRound,
    answerKey: string,
    answer: unknown,
    result: unknown,
    correct: boolean,
    payload: AnyPayload,
    vocabularyEntryId?: string
  ): Promise<void> {
    await this.db.$transaction(async (tx) => {
      await tx.gameAttempt.create({
        data: {
          roundId: round.id,
          userId: round.userId,
          workspaceId: round.workspaceId,
          vocabularyEntryId,
          answerKey,
          answer: answer as Prisma.InputJsonValue,
          result: result as Prisma.InputJsonValue,
          correct
        }
      });
      const attempts = await tx.gameAttempt.count({ where: { roundId: round.id } });
      await tx.gameRound.update({
        where: { id: round.id },
        data: { payload: payload as Prisma.InputJsonValue, score: attempts }
      });
    });
  }

  private async findRound(
    userId: string,
    workspaceId: string,
    roundId: string
  ): Promise<GameRound> {
    const round = await this.db.gameRound.findFirst({
      where: { id: roundId, userId, workspaceId }
    });
    if (!round) {
      throw notFound('GAME_ROUND_NOT_FOUND', 'Game round not found');
    }
    if (round.status === 'ACTIVE' && round.expiresAt <= new Date()) {
      await this.db.gameRound.update({ where: { id: round.id }, data: { status: 'EXPIRED' } });
      throw conflict('GAME_ROUND_EXPIRED', 'Game round expired');
    }
    return round;
  }

  private async findExistingAttempt(
    roundId: string,
    answerKey: string
  ): Promise<GameAttempt | null> {
    return this.db.gameAttempt.findUnique({
      where: { roundId_answerKey: { roundId, answerKey } }
    });
  }
}

export function buildFlashcardsPayload(
  items: TrainingSessionItem[],
  random: RandomProvider
): FlashPayload {
  return {
    cards: shuffle(items, random)
      .slice(0, 10)
      .map((item) => ({
        cardId: randomOpaqueId(),
        itemId: item.id,
        vocabularyEntryId: item.vocabularyEntryId,
        front: { term: item.term, targetDefinition: item.targetDefinition },
        back: {
          baseMeaning: item.baseMeaning,
          exampleTarget: item.exampleTarget,
          exampleBase: item.exampleBase,
          metadata: item.metadata
        },
        answered: false
      }))
  };
}

export function buildQuizPayload(
  items: TrainingSessionItem[],
  random: RandomProvider
): QuizPayload {
  const eligible = items.filter(
    (item): item is TrainingSessionItem & { targetDefinition: string } =>
      Boolean(item.targetDefinition)
  );
  if (eligible.length < 2) {
    throw unprocessable(
      'QUIZ_NOT_ENOUGH_DEFINITIONS',
      'Quiz requires at least 2 words with targetDefinition'
    );
  }
  return {
    questions: shuffle(eligible, random).map((item) => {
      const distractors = shuffle(
        eligible
          .filter((candidate) => candidate.id !== item.id)
          .map((candidate) => candidate.targetDefinition)
          .filter(
            (definition, index, definitions) =>
              definition !== item.targetDefinition && definitions.indexOf(definition) === index
          ),
        random
      ).slice(0, 3);
      if (distractors.length === 0) {
        throw unprocessable('QUIZ_OPTIONS_NOT_AVAILABLE', 'Cannot build at least 2 quiz options');
      }
      const optionValues = shuffle([item.targetDefinition, ...distractors], random);
      const options = optionValues.map((value) => ({ optionId: randomOpaqueId(), value }));
      const correct = options.find((option) => option.value === item.targetDefinition);
      if (!correct) {
        throw unprocessable('QUIZ_OPTIONS_NOT_AVAILABLE', 'Cannot build correct quiz option');
      }
      return {
        questionId: randomOpaqueId(),
        itemId: item.id,
        vocabularyEntryId: item.vocabularyEntryId,
        term: item.term,
        options,
        correctOptionId: correct.optionId,
        answered: false
      };
    })
  };
}

function isReviewRating(value: unknown): value is 'AGAIN' | 'HARD' | 'GOOD' | 'EASY' {
  return value === 'AGAIN' || value === 'HARD' || value === 'GOOD' || value === 'EASY';
}

function sanitizePayload(gameType: GameType, payload: AnyPayload): unknown {
  if (gameType === 'QUIZ') {
    const quiz = payload as QuizPayload;
    return {
      questions: quiz.questions.map(
        ({ correctOptionId: _correctOptionId, ...question }) => question
      )
    };
  }
  if (gameType === 'MEMORY') {
    const memory = payload as MemoryPayload;
    return {
      cards: memory.cards.map(({ itemId: _itemId, ...card }) => card)
    };
  }
  if (gameType === 'MATCHING') {
    const matching = payload as MatchingPayload;
    return {
      left: matching.left.map(({ itemId: _itemId, ...item }) => item),
      right: matching.right.map(({ itemId: _itemId, ...item }) => item)
    };
  }
  return payload;
}
