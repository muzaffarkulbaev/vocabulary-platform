import { addDays, addSeconds } from '../shared/time.js';

export type ReviewRating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';
export type LearningState = 'NEW' | 'LEARNING' | 'REVIEW' | 'MASTERED' | 'DIFFICULT';

export interface ReviewProgressState {
  state: LearningState;
  dueAt: Date;
  lastReviewedAt: Date | null;
  difficulty: number;
  stability: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  masteryScore: number;
}

export interface ReviewScheduler {
  schedule(
    current: ReviewProgressState | null,
    rating: ReviewRating,
    now: Date
  ): ReviewProgressState;
}

export class DeterministicReviewScheduler implements ReviewScheduler {
  schedule(
    current: ReviewProgressState | null,
    rating: ReviewRating,
    now: Date
  ): ReviewProgressState {
    const base = current ?? {
      state: 'NEW' as LearningState,
      dueAt: now,
      lastReviewedAt: null,
      difficulty: 0,
      stability: 0,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      masteryScore: 0
    };

    const reps = base.reps + 1;
    const lapses = rating === 'AGAIN' ? base.lapses + 1 : base.lapses;
    const difficultyDelta =
      rating === 'AGAIN' ? 0.25 : rating === 'HARD' ? 0.1 : rating === 'GOOD' ? -0.05 : -0.12;
    const difficulty = Math.min(1, Math.max(0, base.difficulty + difficultyDelta));
    const interval = this.nextIntervalDays(base, rating);
    const dueAt = interval === 0 ? addSeconds(now, 10 * 60) : addDays(now, interval);
    const stability =
      rating === 'AGAIN'
        ? Math.max(0.1, base.stability * 0.5)
        : Math.max(
            1,
            base.stability + interval * (rating === 'EASY' ? 0.35 : rating === 'GOOD' ? 0.2 : 0.1)
          );
    const masteryScore = Math.min(
      1,
      Math.max(0, base.masteryScore + this.masteryDelta(rating, interval))
    );
    const state = this.nextState(rating, interval, reps, lapses, masteryScore);

    return {
      state,
      dueAt,
      lastReviewedAt: now,
      difficulty,
      stability,
      scheduledDays: interval,
      reps,
      lapses,
      masteryScore
    };
  }

  private nextIntervalDays(current: ReviewProgressState, rating: ReviewRating): number {
    if (rating === 'AGAIN') {
      return 0;
    }
    if (current.reps === 0) {
      return rating === 'HARD' ? 1 : rating === 'GOOD' ? 2 : 4;
    }
    const base = Math.max(1, current.scheduledDays);
    if (rating === 'HARD') {
      return Math.max(1, Math.ceil(base * 1.2));
    }
    if (rating === 'GOOD') {
      return Math.ceil(base * 2.3);
    }
    return Math.ceil(base * 3.5 + 1);
  }

  private masteryDelta(rating: ReviewRating, interval: number): number {
    if (rating === 'AGAIN') {
      return -0.25;
    }
    if (rating === 'HARD') {
      return 0.04;
    }
    return interval >= 21 ? 0.18 : rating === 'EASY' ? 0.14 : 0.1;
  }

  private nextState(
    rating: ReviewRating,
    interval: number,
    reps: number,
    lapses: number,
    masteryScore: number
  ): LearningState {
    if (rating === 'AGAIN') {
      return lapses >= 2 ? 'DIFFICULT' : 'LEARNING';
    }
    if (reps >= 4 && interval >= 21 && masteryScore >= 0.75) {
      return 'MASTERED';
    }
    return interval >= 1 ? 'REVIEW' : 'LEARNING';
  }
}
