import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAnswerGame, useCompleteGame, useGameRound } from '../../api/client/hooks';
import type { FlashcardPayload, ReviewRating } from '../../api/types';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { GameBackButton, GameDone, ratings } from './GameUtils';

export function FlashcardsPage() {
  const { workspaceId = '', roundId = '' } = useParams();
  const round = useGameRound<FlashcardPayload>(workspaceId, roundId);
  const answer = useAnswerGame(workspaceId, roundId);
  const { mutate: completeGame } = useCompleteGame(workspaceId, roundId);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const cards = round.data?.payload.cards ?? [];
  const current = cards[index];
  const completedCount = cards.filter((card) => card.answered).length;
  const done = cards.length > 0 && completedCount >= cards.length;

  useEffect(() => {
    if (done && round.data?.status === 'ACTIVE') completeGame();
  }, [completeGame, done, round.data?.status]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        setRevealed((value) => !value);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const metadata = useMemo(() => {
    const data = current?.back.metadata;
    if (!data) return [];
    return Object.entries(data).filter(([, value]) => typeof value === 'string');
  }, [current]);

  if (round.isLoading) return <PageLoading />;
  if (round.isError) return <ErrorState error={round.error} onRetry={() => void round.refetch()} />;
  if (done) {
    return <GameDone title="Flashcards завершены" text={`${completedCount} карточек оценено.`} sessionId={round.data?.sessionId} />;
  }
  if (!current) return <GameDone title="Нет карточек" text="В раунде нет карточек." sessionId={round.data?.sessionId} />;

  async function rate(rating: ReviewRating) {
    await answer.mutateAsync({ cardId: current.cardId, rating });
    const nextIndex = Math.min(index + 1, cards.length - 1);
    setIndex(nextIndex);
    setRevealed(false);
  }

  return (
    <section className="mx-auto grid max-w-3xl gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GameBackButton sessionId={round.data?.sessionId} />
          <h1 className="text-xl font-bold">Flashcards</h1>
        </div>
        <p className="text-sm text-slate-300">
          {completedCount + 1} / {cards.length}
        </p>
      </div>
      <button
        type="button"
        className={`flip-card-button rounded-xl text-center ${revealed ? 'is-flipped' : ''}`}
        onClick={() => setRevealed((value) => !value)}
        aria-label={revealed ? 'Скрыть ответ' : 'Показать ответ'}
        aria-live="polite"
        aria-pressed={revealed}
      >
        <div className="flip-card-inner min-h-80">
          <div className="flip-card-face elevated rounded-xl p-6" aria-hidden={revealed}>
            <div>
              <p className="text-wrap-safe text-4xl font-bold">{current.front.term}</p>
              {current.front.targetDefinition ? <p className="mt-4 text-wrap-safe text-slate-300">{current.front.targetDefinition}</p> : null}
            </div>
          </div>
          <div className="flip-card-face flip-card-back elevated rounded-xl p-6" aria-hidden={!revealed}>
            <div>
              <p className="text-wrap-safe text-3xl font-bold text-cyan-100">{current.back.baseMeaning}</p>
              {current.back.exampleTarget ? <p className="mt-4 text-wrap-safe text-slate-300">{current.back.exampleTarget}</p> : null}
              {current.back.exampleBase ? <p className="mt-2 text-wrap-safe text-slate-400">{current.back.exampleBase}</p> : null}
              {metadata.map(([key, value]) => (
                <p key={key} className="mt-2 text-sm text-slate-300">
                  {key}: {String(value)}
                </p>
              ))}
            </div>
          </div>
        </div>
      </button>
      {revealed ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ratings.map(([rating, label]) => (
            <Button key={rating} type="button" variant={rating === 'AGAIN' ? 'danger' : rating === 'EASY' ? 'primary' : 'secondary'} isLoading={answer.isPending} onClick={() => void rate(rating)}>
              {label}
            </Button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
