import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DailyStats, OverviewStats } from '../../api/types';

export function MetricGrid({ overview }: { overview: OverviewStats }) {
  const metrics = [
    ['Личных слов', overview.personalWordsTotal],
    ['Добавлено сегодня', overview.addedToday],
    ['За 7 дней', overview.addedLast7Days],
    ['Повторов сегодня', overview.reviewsToday],
    ['Due сейчас', overview.dueNow],
    ['Mastered', overview.masteredCount],
    ['Streak', `${overview.currentStreak} дн.`],
    ['Accuracy', overview.reviewAccuracy == null ? '—' : `${Math.round(overview.reviewAccuracy * 100)}%`]
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(([label, value]) => (
        <div key={label} className="surface rounded-md p-4">
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold">{value}</p>
        </div>
      ))}
    </div>
  );
}

export function DailyChart({ data }: { data: DailyStats[] }) {
  return (
    <div className="h-72 min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="#27405f" strokeDasharray="4 4" />
          <XAxis dataKey="date" stroke="#9fb4ca" tick={{ fontSize: 12 }} />
          <YAxis stroke="#9fb4ca" tick={{ fontSize: 12 }} />
          <Tooltip contentStyle={{ background: '#0d1b2d', border: '1px solid #27405f', color: '#ecf6ff' }} />
          <Legend />
          <Bar dataKey="addedWords" name="Слова" fill="#21c7c7" />
          <Bar dataKey="reviews" name="Повторы" fill="#f2b94b" />
          <Bar dataKey="completedGames" name="Игры" fill="#55d48b" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
