import { describe, expect, it } from 'vitest';
import type { TrainingSessionItem } from '../../src/generated/prisma/client.js';
import type { RandomProvider } from '../../src/domain/random.js';
import { buildFlashcardsPayload, buildQuizPayload } from '../../src/application/gameService.js';

class ZeroRandomProvider implements RandomProvider {
  next(): number {
    return 0;
  }
}

describe('buildQuizPayload', () => {
  it('keeps the correct option after shuffling and limiting choices', () => {
    const items = makeItems(10);

    const payload = buildQuizPayload(items, new ZeroRandomProvider());

    expect(payload.questions).toHaveLength(items.length);
    for (const question of payload.questions) {
      expect(question.options).toHaveLength(4);
      expect(question.options.some((option) => option.optionId === question.correctOptionId)).toBe(
        true
      );
    }
  });
});

describe('buildFlashcardsPayload', () => {
  it('limits every round to 10 cards', () => {
    const payload = buildFlashcardsPayload(makeItems(30), new ZeroRandomProvider());

    expect(payload.cards).toHaveLength(10);
    expect(new Set(payload.cards.map((card) => card.itemId)).size).toBe(10);
  });
});

function makeItems(count: number): TrainingSessionItem[] {
  return Array.from({ length: count }, (_, index): TrainingSessionItem => ({
    id: `item-${index}`,
    sessionId: 'session-id',
    vocabularyEntryId: `word-${index}`,
    position: index,
    term: `word ${index}`,
    targetDefinition: `definition ${index}`,
    baseMeaning: `meaning ${index}`,
    exampleTarget: null,
    exampleBase: null,
    metadata: null,
    createdAt: new Date(0)
  }));
}
