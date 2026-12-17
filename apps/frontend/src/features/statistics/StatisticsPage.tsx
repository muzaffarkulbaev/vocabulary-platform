import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDailyStats, useGamesStats, useOverviewStats, useStatsSummary } from '../../api/client/hooks';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { DailyChart, MetricGrid } from './StatsWidgets';

export function StatisticsPage() {
  const { workspaceId = '' } = useParams();
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const overview = useOverviewStats(workspaceId);
  const daily = useDailyStats(workspaceId, range);
  const games = useGamesStats(workspaceId);
  const summary = useStatsSummary();

  if (overview.isLoading || daily.isLoading) return <PageLoading />;
  if (overview.isError) return <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />;
  if (!overview.data) return null;

  return (
    <section className="grid gap-6">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Статистика</h1>
          <p className="text-sm text-slate-300">Отдельно для текущего workspace.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={range === '7d' ? 'primary' : 'secondary'} onClick={() => setRange('7d')}>7 дней</Button>
          <Button variant={range === '30d' ? 'primary' : 'secondary'} onClick={() => setRange('30d')}>30 дней</Button>
        </div>
      </div>
      <MetricGrid overview={overview.data} />
      <section className="surface rounded-md p-4">
        <h2 className="mb-3 text-lg font-semibold">Daily</h2>
        <DailyChart data={daily.data ?? []} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="p-2">Дата</th>
                <th className="p-2">Слова</th>
                <th className="p-2">Повторы</th>
                <th className="p-2">Верно</th>
                <th className="p-2">Ошибки</th>
                <th className="p-2">Игры</th>
              </tr>
            </thead>
            <tbody>
              {daily.data?.map((day) => (
                <tr key={day.date} className="border-t border-slate-800">
                  <td className="p-2">{day.date}</td>
                  <td className="p-2">{day.addedWords}</td>
                  <td className="p-2">{day.reviews}</td>
                  <td className="p-2">{day.correctAnswers}</td>
                  <td className="p-2">{day.incorrectAnswers}</td>
                  <td className="p-2">{day.completedGames}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="surface rounded-md p-4">
        <h2 className="mb-3 text-lg font-semibold">Games</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(games.data?.byType ?? {}).map(([type, value]) => (
            <div key={type} className="rounded-md border border-slate-800 bg-slate-950/40 p-3">
              <p className="font-semibold">{type}</p>
              <p className="text-sm text-slate-300">{value.completed} завершено · score {value.score}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="surface rounded-md p-4">
        <h2 className="mb-3 text-lg font-semibold">Все workspaces</h2>
        <div className="grid gap-2">
          {summary.data?.map((item) => (
            <div key={item.workspaceId} className="rounded-md border border-slate-800 bg-slate-950/40 p-3 text-sm">
              {item.workspaceId}: {item.overview.personalWordsTotal} слов, due {item.overview.dueNow}
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
