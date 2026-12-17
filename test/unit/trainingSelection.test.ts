import { describe, expect, it } from 'vitest';
import { SeededRandomProvider } from '../../src/domain/random.js';
import { selectTrainingWords } from '../../src/application/trainingService.js';
import type { VocabularyEntry } from '../../src/generated/prisma/client.js';

function word(id: string, scope: 'USER' | 'GLOBAL'): VocabularyEntry {
  return {
    id,
    scope,
    ownerUserId: scope === 'USER' ? 'user-id' : null,
    workspaceId: scope === 'USER' ? 'workspace-id' : null,
    learningLanguageCode: 'en',
    baseLanguageCode: 'ru',
    term: id,
    normalizedTerm: id,
    targetDefinition: `definition ${id}`,
    baseMeaning: `meaning ${id}`,
    exampleTarget: null,
    exampleBase: null,
    partOfSpeech: null,
    pronunciation: null,
    notes: null,
    metadata: null,
    topicId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  };
}

describe('selectTrainingWords', () => {
  it('returns USER-only words without duplicates', () => {
    const selected = selectTrainingWords(
      Array.from({ length: 12 }, (_, index) => word(`u-${index}`, 'USER')),
      Array.from({ length: 12 }, (_, index) => word(`g-${index}`, 'GLOBAL')),
      10,
      'USER',
      new SeededRandomProvider(1)
    );
    expect(selected).toHaveLength(10);
    expect(new Set(selected.map((item) => item.id)).size).toBe(10);
    expect(selected.every((item) => item.scope === 'USER')).toBe(true);
  });

  it('compensates MIXED source when one side is short', () => {
    const selected = selectTrainingWords(
      Array.from({ length: 3 }, (_, index) => word(`u-${index}`, 'USER')),
      Array.from({ length: 20 }, (_, index) => word(`g-${index}`, 'GLOBAL')),
      10,
      'MIXED',
      new SeededRandomProvider(2)
    );
    expect(selected).toHaveLength(10);
    expect(new Set(selected.map((item) => item.id)).size).toBe(10);
    expect(selected.some((item) => item.scope === 'USER')).toBe(true);
    expect(selected.some((item) => item.scope === 'GLOBAL')).toBe(true);
  });

  it('surfaces insufficient availability through a short result', () => {
    const selected = selectTrainingWords(
      Array.from({ length: 4 }, (_, index) => word(`u-${index}`, 'USER')),
      [],
      10,
      'USER',
      new SeededRandomProvider(3)
    );
    expect(selected).toHaveLength(4);
  });
});
