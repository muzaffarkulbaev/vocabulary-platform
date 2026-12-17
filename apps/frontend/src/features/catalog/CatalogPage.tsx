import { BookOpen, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useCatalogWords, useTopics } from '../../api/client/hooks';
import { EmptyState, ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Form';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';

export function CatalogPage() {
  const { workspaceId = '' } = useParams();
  const [search, setSearch] = useState('');
  const [topicId, setTopicId] = useState('');
  const debounced = useDebouncedValue(search);
  const params = useMemo(() => ({ search: debounced || undefined, topicId: topicId || undefined, limit: 30, offset: 0 }), [debounced, topicId]);
  const topics = useTopics(workspaceId);
  const words = useCatalogWords(workspaceId, params);

  if (topics.isLoading || words.isLoading) return <PageLoading />;
  if (words.isError) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;

  return (
    <section className="grid gap-5">
      <div>
        <h1 className="text-2xl font-bold">Базовый словарь</h1>
        <p className="text-sm text-slate-300">Read-only каталог автоматически фильтруется по языковой паре workspace.</p>
      </div>
      <div className="surface grid gap-3 rounded-md p-3">
        <label className="relative">
          <Search aria-hidden className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input className="pl-9" placeholder="Поиск в каталоге" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Темы">
          <Button type="button" variant={!topicId ? 'primary' : 'secondary'} onClick={() => setTopicId('')}>
            Все
          </Button>
          {topics.data?.map((topic) => (
            <Button key={topic.id} type="button" variant={topicId === topic.id ? 'primary' : 'secondary'} onClick={() => setTopicId(topic.id)}>
              {topic.title}
            </Button>
          ))}
        </div>
      </div>
      {words.data?.data.length === 0 ? (
        <EmptyState title="Каталог пуст для этой пары" text="Можно добавить личные слова или импортировать глобальный каталог через backend CLI." />
      ) : (
        <div className="grid gap-3">
          {words.data?.data.map((word) => (
            <article key={word.id} className="surface grid gap-4 rounded-md p-4 md:grid-cols-[220px_minmax(0,1fr)]">
              <div className="flex min-w-0 items-start gap-3">
                <BookOpen aria-hidden className="mt-1 h-4 w-4 shrink-0 text-cyan-200" />
                <div className="min-w-0 space-y-1">
                  <h2 className="truncate text-xl font-semibold" title={word.term}>{word.term}</h2>
                  <p className="text-sm text-slate-400">
                    {word.topic?.title ?? 'Без темы'} · {word.progress?.state ?? 'NEW'}
                  </p>
                </div>
              </div>
              <div className="grid min-w-0 gap-3 md:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-wrap-safe text-sm leading-6 text-slate-200">{word.targetDefinition ?? 'Definition не задан'}</p>
                  {word.exampleTarget ? <p className="mt-2 text-wrap-safe text-sm leading-6 text-slate-400">{word.exampleTarget}</p> : null}
                </div>
                <p className="text-wrap-safe text-sm leading-6 text-cyan-100">{word.baseMeaning}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
