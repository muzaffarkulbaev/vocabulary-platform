import { ArrowLeft, CheckCircle, CreditCard, Grid2X2, HelpCircle, Link2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useCompleteTrainingSession, useStartGame, useTrainingSession } from '../../api/client/hooks';
import type { GameType } from '../../api/types';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { toUserMessage } from '../../api/client/errors';
import { useState } from 'react';

const games: Array<{ type: GameType; label: string; icon: typeof CreditCard; route: string }> = [
  { type: 'FLASHCARDS', label: 'Flashcards', icon: CreditCard, route: 'flashcards' },
  { type: 'MEMORY', label: 'Memory', icon: Grid2X2, route: 'memory' },
  { type: 'QUIZ', label: 'Quiz', icon: HelpCircle, route: 'quiz' },
  { type: 'MATCHING', label: 'Matching', icon: Link2, route: 'matching' }
];

export function TrainingHubPage() {
  const { workspaceId = '', sessionId = '' } = useParams();
  const navigate = useNavigate();
  const session = useTrainingSession(workspaceId, sessionId);
  const startGame = useStartGame(workspaceId, sessionId);
  const completeSession = useCompleteTrainingSession(workspaceId, sessionId);
  const [message, setMessage] = useState('');

  if (session.isLoading) return <PageLoading />;
  if (session.isError) return <ErrorState error={session.error} onRetry={() => void session.refetch()} />;
  const data = session.data;
  if (!data) return null;

  async function start(type: GameType, route: string) {
    setMessage('');
    try {
      const round = await startGame.mutateAsync({ gameType: type });
      navigate(`/w/${workspaceId}/games/${round.id}/${route}`);
    } catch (error) {
      setMessage(toUserMessage(error));
    }
  }

  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost" onClick={() => navigate(`/w/${workspaceId}/train`)}>
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Назад
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Выбор игры</h1>
          <p className="text-sm text-slate-300">
            {data.count} слов · {sourceLabel(data.source)} · {statusLabel(data.status)}
          </p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {games.map((game) => (
          <button
            key={game.type}
            type="button"
            className="surface grid min-h-28 content-between gap-3 rounded-md p-4 text-left hover:border-cyan-300"
            disabled={data.status !== 'ACTIVE' || startGame.isPending}
            onClick={() => void start(game.type, game.route)}
          >
            <game.icon aria-hidden className="h-6 w-6 text-cyan-200" />
            <span className="text-lg font-semibold">{game.label}</span>
          </button>
        ))}
      </div>
      {message ? (
        <p className="rounded-md border border-amber-400/40 bg-amber-950/30 p-3 text-sm text-amber-100" role="alert">
          {message}
        </p>
      ) : null}
      <div className="surface rounded-md p-4">
        <h2 className="mb-3 text-lg font-semibold">Слова тренировки</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.items?.map((item) => (
            <div key={item.id} className="rounded-md border border-slate-800 bg-slate-950/40 p-3">
              <p className="text-wrap-safe font-semibold">{item.term}</p>
              <p className="text-wrap-safe text-sm text-slate-300">{item.baseMeaning}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => completeSession.mutate()} disabled={data.status !== 'ACTIVE'}>
          <CheckCircle aria-hidden className="h-4 w-4" />
          Завершить тренировку
        </Button>
        <Link to={`/w/${workspaceId}/train`}>
          <Button variant="ghost">Новая тренировка</Button>
        </Link>
      </div>
    </section>
  );
}

function sourceLabel(source: 'USER' | 'GLOBAL' | 'MIXED'): string {
  return { USER: 'личные слова', GLOBAL: 'базовый словарь', MIXED: 'смешанный набор' }[source];
}

function statusLabel(status: 'ACTIVE' | 'COMPLETED' | 'EXPIRED'): string {
  return { ACTIVE: 'активна', COMPLETED: 'завершена', EXPIRED: 'истекла' }[status];
}
