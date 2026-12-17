import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAnswerGame, useCompleteGame, useGameRound } from '../../api/client/hooks';
import type { MemoryPayload } from '../../api/types';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { GameBackButton, GameDone } from './GameUtils';

export function MemoryPage() {
  const { workspaceId = '', roundId = '' } = useParams();
  const round = useGameRound<MemoryPayload>(workspaceId, roundId);
  const answer = useAnswerGame(workspaceId, roundId);
  const { mutate: completeGame } = useCompleteGame(workspaceId, roundId);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [locked, setLocked] = useState(false);
  const cards = useMemo(() => round.data?.payload.cards ?? [], [round.data?.payload.cards]);
  const matchedTotal = useMemo(() => new Set(cards.filter((card) => card.matched || matched.has(card.cardId)).map((card) => card.cardId)).size, [cards, matched]);
  const done = cards.length > 0 && matchedTotal === cards.length;

  useEffect(() => {
    if (done && round.data?.status === 'ACTIVE') completeGame();
  }, [completeGame, done, round.data?.status]);

  if (round.isLoading) return <PageLoading />;
  if (round.isError) return <ErrorState error={round.error} onRetry={() => void round.refetch()} />;
  if (done) {
    return <GameDone title="Memory завершена" text="Все пары найдены." sessionId={round.data?.sessionId} />;
  }

  async function choose(cardId: string) {
    if (locked || open.includes(cardId) || matched.has(cardId)) return;
    const next = [...open, cardId];
    setOpen(next);
    if (next.length === 2) {
      setLocked(true);
      const result = await answer.mutateAsync({ cardIds: next });
      if (result.correct) {
        setMatched((current) => new Set([...current, ...next]));
        setOpen([]);
        setLocked(false);
      } else {
        window.setTimeout(() => {
          setOpen([]);
          setLocked(false);
        }, 900);
      }
    }
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GameBackButton sessionId={round.data?.sessionId} />
          <h1 className="text-xl font-bold">Memory</h1>
        </div>
        <p className="rounded-md border border-cyan-300/50 bg-cyan-950/50 px-3 py-2 text-sm font-semibold text-cyan-100">
          Найдено {matchedTotal / 2} из {cards.length / 2} пар
        </p>
      </div>
      <div className="mx-auto grid w-full max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((card) => {
          const visible = open.includes(card.cardId) || matched.has(card.cardId) || card.matched;
          return (
            <button
              key={card.cardId}
              type="button"
              className={`aspect-square min-w-0 rounded-md border p-3 text-base font-semibold text-wrap-safe transition-colors ${visible ? 'border-cyan-300 bg-slate-700' : 'border-slate-600 bg-slate-800 text-transparent'}`}
              disabled={locked || matched.has(card.cardId) || card.matched}
              onClick={() => void choose(card.cardId)}
            >
              {visible ? card.value : 'card'}
            </button>
          );
        })}
      </div>
    </section>
  );
}
