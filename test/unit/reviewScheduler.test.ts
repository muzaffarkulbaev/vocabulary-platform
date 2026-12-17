import { describe, expect, it } from 'vitest';
import {
  DeterministicReviewScheduler,
  type ReviewProgressState
} from '../../src/domain/reviewScheduler.js';

const scheduler = new DeterministicReviewScheduler();
const now = new Date('2026-08-04T10:00:00.000Z');

describe('DeterministicReviewScheduler', () => {
  it('schedules a new AGAIN card for near-term relearning', () => {
    const next = scheduler.schedule(null, 'AGAIN', now);
    expect(next.state).toBe('LEARNING');
    expect(next.lapses).toBe(1);
    expect(next.scheduledDays).toBe(0);
    expect(next.dueAt.getTime()).toBeGreaterThan(now.getTime());
  });

  it.each([
    ['HARD', 1],
    ['GOOD', 2],
    ['EASY', 4]
  ] as const)('schedules a new %s card with deterministic first interval', (rating, interval) => {
    const next = scheduler.schedule(null, rating, now);
    expect(next.state).toBe('REVIEW');
    expect(next.scheduledDays).toBe(interval);
    expect(next.reps).toBe(1);
  });

  it('moves repeated long interval cards to mastered through central policy', () => {
    const previous: ReviewProgressState = {
      state: 'REVIEW',
      dueAt: new Date('2026-08-01T10:00:00.000Z'),
      lastReviewedAt: new Date('2026-08-01T10:00:00.000Z'),
      difficulty: 0.1,
      stability: 30,
      scheduledDays: 21,
      reps: 4,
      lapses: 0,
      masteryScore: 0.72
    };
    const next = scheduler.schedule(previous, 'EASY', now);
    expect(next.state).toBe('MASTERED');
    expect(next.scheduledDays).toBeGreaterThanOrEqual(21);
  });

  it('marks repeated lapses as difficult', () => {
    const previous: ReviewProgressState = {
      state: 'LEARNING',
      dueAt: now,
      lastReviewedAt: now,
      difficulty: 0.5,
      stability: 1,
      scheduledDays: 1,
      reps: 1,
      lapses: 1,
      masteryScore: 0.2
    };
    const next = scheduler.schedule(previous, 'AGAIN', now);
    expect(next.state).toBe('DIFFICULT');
    expect(next.lapses).toBe(2);
  });
});
