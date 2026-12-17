import { Play } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCreateTrainingSession, useTopics } from '../../api/client/hooks';
import { ApiError } from '../../api/client/errors';
import { Button } from '../../components/ui/Button';

export function TrainingSetupPage() {
  const { workspaceId = '' } = useParams();
  const navigate = useNavigate();
  const [source, setSource] = useState<'USER' | 'GLOBAL' | 'MIXED'>('MIXED');
  const [count, setCount] = useState(10);
  const [topicIds, setTopicIds] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const topics = useTopics(workspaceId);
  const createSession = useCreateTrainingSession(workspaceId);
  const validCount = count >= 10 && count <= 30;

  async function start() {
    setMessage('');
    try {
      const session = await createSession.mutateAsync({ count, source, topicIds });
      navigate(`/w/${workspaceId}/train/${session.id}`);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'NOT_ENOUGH_WORDS') {
        setMessage(`Недостаточно слов: доступно ${String(error.details.availableCount ?? 0)}, нужно ${count}.`);
      } else if (error instanceof Error) {
        setMessage(error.message);
      }
    }
  }

  return (
    <section className="mx-auto grid max-w-4xl gap-5">
      <div>
        <h1 className="text-2xl font-bold">Новая тренировка</h1>
        <p className="text-sm text-slate-300">Один набор слов используется во всех четырёх играх.</p>
      </div>
      <div className="surface grid gap-5 rounded-md p-5">
        <div>
          <p className="mb-2 text-sm font-semibold">Источник</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              ['USER', 'Мои', 'Только личные слова'],
              ['GLOBAL', 'Базовые', 'Глобальный каталог'],
              ['MIXED', 'Смешанные', 'Компенсирует нехватку одного источника']
            ].map(([value, label, hint]) => (
              <button
                key={value}
                type="button"
                className={`rounded-md border p-4 text-left ${source === value ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-slate-700 bg-slate-900 text-slate-100'}`}
                onClick={() => setSource(value as typeof source)}
              >
                <span className="font-semibold">{label}</span>
                <span className="block text-sm opacity-80">{hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="grid gap-2 text-sm font-semibold">
            Количество: {count}
            <input min={10} max={30} type="range" value={count} onChange={(event) => setCount(Number(event.target.value))} />
            <input
              className="min-h-11 w-28 rounded-md border border-slate-600 bg-slate-950 px-3"
              type="number"
              min={10}
              max={30}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
            />
          </label>
          {!validCount ? <p className="mt-2 text-sm text-rose-300">Количество должно быть от 10 до 30</p> : null}
        </div>

        {source !== 'USER' ? (
          <div>
            <p className="mb-2 text-sm font-semibold">Темы</p>
            <div className="flex flex-wrap gap-2">
              {topics.data?.map((topic) => {
                const checked = topicIds.includes(topic.id);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    className={`rounded-md border px-3 py-2 text-sm ${checked ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-slate-700 bg-slate-900'}`}
                    onClick={() => setTopicIds((current) => (checked ? current.filter((id) => id !== topic.id) : [...current, topic.id]))}
                  >
                    {topic.title}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {message ? <p className="rounded-md border border-amber-400/40 bg-amber-950/30 p-3 text-sm text-amber-100">{message}</p> : null}
        <Button type="button" disabled={!validCount} isLoading={createSession.isPending} onClick={() => void start()}>
          <Play aria-hidden className="h-4 w-4" />
          Начать
        </Button>
      </div>
    </section>
  );
}
