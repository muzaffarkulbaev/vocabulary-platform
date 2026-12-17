import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDueReviews, useRateReview } from '../../api/client/hooks';
import type { ReviewRating } from '../../api/types';
import { EmptyState, ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { ratings } from '../games/GameUtils';

export function ReviewsPage() {
  const { workspaceId = '' } = useParams();
  const due = useDueReviews(workspaceId);
  const rate = useRateReview(workspaceId);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answered, setAnswered] = useState<Record<ReviewRating, number>>({ AGAIN: 0, HARD: 0, GOOD: 0, EASY: 0 });
  const words = due.data?.data ?? [];
  const current = words[index];

  if (due.isLoading) return <PageLoading />;
  if (due.isError) return <ErrorState error={due.error} onRetry={() => void due.refetch()} />;
  if (!current) {
    return (
      <EmptyState
        title={index > 0 ? 'Повторение завершено' : 'На сегодня всё'}
        text={index > 0 ? `Ответы: ${Object.entries(answered).map(([key, value]) => `${key} ${value}`).join(', ')}` : 'Due слов сейчас нет.'}
      />
    );
  }

  async function submit(rating: ReviewRating) {
    await rate.mutateAsync({ wordId: current.id, rating });
    setAnswered((state) => ({ ...state, [rating]: state[rating] + 1 }));
    setIndex((value) => value + 1);
    setRevealed(false);
  }

  return (
    <section className="mx-auto grid max-w-3xl gap-5">
      <div className="flex justify-between">
        <h1 className="text-xl font-bold">Повторение</h1>
        <p className="text-sm text-slate-300">{index + 1} / {words.length}</p>
      </div>
      <button
        type="button"
        className={`flip-card-button rounded-xl text-center ${revealed ? 'is-flipped' : ''}`}
        onClick={() => setRevealed((value) => !value)}
        aria-label={revealed ? 'Скрыть ответ' : 'Показать ответ'}
        aria-pressed={revealed}
      >
        <div className="flip-card-inner min-h-72">
          <div className="flip-card-face elevated rounded-xl p-6" aria-hidden={revealed}>
            <div>
              <p className="text-wrap-safe text-4xl font-bold">{current.term}</p>
              <p className="mt-5 text-sm text-slate-400">Tap для ответа</p>
            </div>
          </div>
          <div className="flip-card-face flip-card-back elevated rounded-xl p-6" aria-hidden={!revealed}>
            <div>
              <p className="text-wrap-safe text-4xl font-bold">{current.term}</p>
              <p className="mt-5 text-wrap-safe text-2xl text-cyan-100">{current.baseMeaning}</p>
            </div>
          </div>
        </div>
      </button>
      {revealed ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ratings.map(([rating, label]) => (
            <Button key={rating} type="button" variant={rating === 'AGAIN' ? 'danger' : 'secondary'} isLoading={rate.isPending} onClick={() => void submit(rating)}>
              {label}
            </Button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
