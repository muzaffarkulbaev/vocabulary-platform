import { describe, expect, it, vi } from 'vitest';
import { isChunkLoadError, recoverFromStaleChunk } from './chunkRecovery';

function createContext() {
  const values = new Map<string, string>();
  return {
    href: 'https://example.test/register',
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value)
    },
    reload: vi.fn()
  };
}

describe('chunk recovery', () => {
  it('recognizes a failed dynamic import', () => {
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://example.test/assets/Register.js'
        )
      )
    ).toBe(true);
    expect(isChunkLoadError(new Error('Request failed'))).toBe(false);
  });

  it('reloads once for the same stale chunk', () => {
    const context = createContext();
    const error = new TypeError(
      'Failed to fetch dynamically imported module: https://example.test/assets/Register.js'
    );

    expect(recoverFromStaleChunk(error, context)).toBe(true);
    expect(recoverFromStaleChunk(error, context)).toBe(false);
    expect(context.reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload for an unrelated application error', () => {
    const context = createContext();

    expect(recoverFromStaleChunk(new Error('Unexpected error'), context)).toBe(false);
    expect(context.reload).not.toHaveBeenCalled();
  });
});
