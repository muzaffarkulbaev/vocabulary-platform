import { describe, expect, it } from 'vitest';
import { additionalEnRuWords } from '../../prisma/catalog/en-ru-additional.js';
import { normalizeTerm } from '../../src/shared/normalize.js';

const expectedTopics = [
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
];

describe('additional EN-RU catalog seed', () => {
  it('contains exactly 20 complete words for every topic', () => {
    for (const topic of expectedTopics) {
      const words = additionalEnRuWords.filter(([topicCode]) => topicCode === topic);
      expect(words, topic).toHaveLength(20);
      for (const row of words) {
        expect(row.slice(1, 6).every((value) => value.trim().length > 0)).toBe(true);
      }
    }
    expect(additionalEnRuWords).toHaveLength(expectedTopics.length * 20);
  });

  it('does not contain duplicate normalized terms', () => {
    const terms = additionalEnRuWords.map(([, term]) => normalizeTerm(term));
    expect(new Set(terms).size).toBe(terms.length);
  });
});
