import { describe, expect, it } from 'vitest';
import { normalizeEmail, normalizeTerm, normalizeText } from '../../src/shared/normalize.js';

describe('normalization helpers', () => {
  it('normalizes email case and surrounding whitespace', () => {
    expect(normalizeEmail('  User@Example.COM  ')).toBe('user@example.com');
  });

  it('normalizes unicode and repeated whitespace in terms', () => {
    expect(normalizeTerm(' reliable   word ')).toBe('reliable word');
  });

  it('preserves readable text while trimming', () => {
    expect(normalizeText('  hello   world  ')).toBe('hello world');
  });
});
