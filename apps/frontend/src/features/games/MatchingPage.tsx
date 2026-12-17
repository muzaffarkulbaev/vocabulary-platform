import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAnswerGame, useCompleteGame, useGameRound } from '../../api/client/hooks';
import type { MatchingPayload } from '../../api/types';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { GameBackButton, GameDone } from './GameUtils';

type MatchingMessage = { text: string; tone: 'info' | 'success' | 'error' };

export function MatchingPage() {
  const { workspaceId = '', roundId = '' } = useParams();
  const round = useGameRound<MatchingPayload>(workspaceId, roundId);
  const answer = useAnswerGame(workspaceId, roundId);
  const { mutate: completeGame } = useCompleteGame(workspaceId, roundId);
  const [leftId, setLeftId] = useState<string | null>(null);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<MatchingMessage | null>(null);
  const payload = round.data?.payload;
  const left = payload?.left ?? [];
  const right = payload?.right ?? [];
  const foundCount = left.filter((item) => item.found || found.has(item.id)).length;
  const done = left.length > 0 && foundCount === left.length;

  useEffect(() => {
    if (done && round.data?.status === 'ACTIVE') completeGame();
  }, [completeGame, done, round.data?.status]);

  if (round.isLoading) return <PageLoading />;
  if (round.isError) return <ErrorState error={round.error} onRetry={() => void round.refetch()} />;
  if (done) {
    return <GameDone title="Matching завершён" text="Все пары найдены." sessionId={round.data?.sessionId} />;
  }

  async function chooseRight(rightId: string) {
    if (!leftId) {
      setMessage({ text: 'Сначала выберите слово слева.', tone: 'info' });
      return;
    }
    const result = await answer.mutateAsync({ leftId, rightId });
    if (result.correct) {
      setFound((current) => new Set([...current, leftId, rightId]));
      setMessage({ text: 'Пара найдена.', tone: 'success' });
    } else {
      setMessage({ text: 'Не совпало. Попробуйте другую пару.', tone: 'error' });
    }
    setLeftId(null);
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GameBackButton sessionId={round.data?.sessionId} />
          <h1 className="text-xl font-bold">Matching</h1>
        </div>
        <div className="flex min-h-12 items-center gap-2 rounded-md border border-emerald-300/60 bg-emerald-950/60 px-4 text-emerald-100">
          <span className="text-sm font-semibold">Найдено пар</span>
          <strong className="text-2xl">{foundCount} / {left.length}</strong>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-2">
          {left.map((item) => {
            const isFound = item.found || found.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={isFound}
                aria-pressed={leftId === item.id}
                className={`rounded-md border p-3 text-left font-medium text-wrap-safe ${isFound ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100' : leftId === item.id ? 'border-cyan-200 bg-cyan-500/25 text-cyan-50' : 'border-slate-600 bg-slate-800 hover:border-cyan-300'}`}
                onClick={() => setLeftId(item.id)}
              >
                {item.value}
              </button>
            );
          })}
        </div>
        <div className="grid gap-2">
          {right.map((item) => {
            const isFound = item.found || found.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={isFound}
                className={`rounded-md border p-3 text-left font-medium text-wrap-safe ${isFound ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100' : 'border-slate-600 bg-slate-800 hover:border-cyan-300'}`}
                onClick={() => void chooseRight(item.id)}
              >
                {item.value}
              </button>
            );
          })}
        </div>
      </div>
      {message ? (
        <p
          className={`rounded-md border-2 p-4 text-lg font-bold ${message.tone === 'success' ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100' : message.tone === 'error' ? 'border-rose-300 bg-rose-500/20 text-rose-100' : 'border-cyan-300 bg-cyan-500/20 text-cyan-50'}`}
          aria-live="polite"
        >
          {message.text}
        </p>
      ) : null}
    </section>
  );
}
