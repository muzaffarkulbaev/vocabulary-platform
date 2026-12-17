import { Plus, RotateCcw, Dumbbell } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useDailyStats, useOverviewStats, useWorkspace } from '../../api/client/hooks';
import { EmptyState, ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { DailyChart, MetricGrid } from './StatsWidgets';

export function DashboardPage() {
  const { workspaceId = '' } = useParams();
  const workspace = useWorkspace(workspaceId);
  const overview = useOverviewStats(workspaceId);
  const daily = useDailyStats(workspaceId, '7d');

  if (overview.isLoading || workspace.isLoading) return <PageLoading />;
  if (overview.isError) return <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />;
  const stats = overview.data;
  if (!stats) return null;

  return (
    <section className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">{workspace.data?.learningLanguageCode} → {workspace.data?.baseLanguageCode}</p>
          <h1 className="text-2xl font-bold">Обзор workspace</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/w/${workspaceId}/reviews`}>
            <Button variant={stats.dueNow > 0 ? 'primary' : 'secondary'}>
              <RotateCcw aria-hidden className="h-4 w-4" />
              {stats.dueNow > 0 ? 'Повторить сегодня' : 'На сегодня всё'}
            </Button>
          </Link>
          <Link to={`/w/${workspaceId}/words?create=1`}>
            <Button variant="secondary">
              <Plus aria-hidden className="h-4 w-4" />
              Добавить слово
            </Button>
          </Link>
          <Link to={`/w/${workspaceId}/train`}>
            <Button variant="secondary">
              <Dumbbell aria-hidden className="h-4 w-4" />
              Начать тренировку
            </Button>
          </Link>
        </div>
      </div>

      <MetricGrid overview={stats} />

      <section className="surface rounded-md p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Активность за 7 дней</h2>
          <Link className="text-sm font-semibold text-cyan-200" to={`/w/${workspaceId}/statistics`}>
            Подробнее
          </Link>
        </div>
        {daily.isLoading ? <PageLoading /> : daily.data ? <DailyChart data={daily.data} /> : null}
      </section>

      {stats.personalWordsTotal === 0 ? (
        <EmptyState
          title="Личный словарь пуст"
          text="Можно начать с глобального каталога или добавить первое слово вручную."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to={`/w/${workspaceId}/catalog`}>
                <Button variant="secondary">Открыть каталог</Button>
              </Link>
              <Link to={`/w/${workspaceId}/words?create=1`}>
                <Button>Добавить слово</Button>
              </Link>
            </div>
          }
        />
      ) : null}
    </section>
  );
}
