import { Edit, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useParams, useSearchParams } from 'react-router-dom';
import { useCreateWord, useDeleteWord, useTopics, useUpdateWord, useWords, useWorkspace } from '../../api/client/hooks';
import type { Word } from '../../api/types';
import { toUserMessage } from '../../api/client/errors';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Form';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { WordForm, type WordFormValues } from './WordForm';

export function WordsPage() {
  const { workspaceId = '' } = useParams();
  const [urlSearchParams, setUrlSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [state, setState] = useState('');
  const [editing, setEditing] = useState<Word | null | undefined>(undefined);
  const debouncedSearch = useDebouncedValue(search);
  const params = useMemo(() => ({ search: debouncedSearch || undefined, state: state || undefined, limit: 30, offset: 0 }), [debouncedSearch, state]);
  const words = useWords(workspaceId, params);
  const topics = useTopics(workspaceId);
  const workspace = useWorkspace(workspaceId);
  const createWord = useCreateWord(workspaceId);
  const updateWord = useUpdateWord(workspaceId);
  const deleteWord = useDeleteWord(workspaceId);
  const createRequested = urlSearchParams.get('create') === '1';

  useEffect(() => {
    if (!createRequested) return;
    setEditing(null);
    setUrlSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('create');
        return next;
      },
      { replace: true }
    );
  }, [createRequested, setUrlSearchParams]);

  if (words.isLoading) return <PageLoading />;
  if (words.isError) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;

  async function submitWord(values: WordFormValues) {
    const payload = {
      term: values.term.trim(),
      baseMeaning: values.baseMeaning.trim(),
      targetDefinition: optionalText(values.targetDefinition),
      exampleTarget: optionalText(values.exampleTarget),
      exampleBase: optionalText(values.exampleBase),
      partOfSpeech: optionalText(values.partOfSpeech),
      pronunciation: optionalText(values.pronunciation),
      notes: optionalText(values.notes),
      topicId: values.topicId || null,
      metadata: optionalText(values.pinyin) ? { pinyin: values.pinyin?.trim() } : undefined
    };
    if (editing) {
      await updateWord.mutateAsync({ wordId: editing.id, body: payload });
    } else {
      await createWord.mutateAsync(payload);
    }
    createWord.reset();
    updateWord.reset();
    setEditing(undefined);
  }

  function openCreate() {
    createWord.reset();
    updateWord.reset();
    setEditing(null);
  }

  const mutationError = createWord.error ?? updateWord.error ?? deleteWord.error;

  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Мои слова</h1>
          <p className="text-sm text-slate-300">{words.data?.meta.total ?? 0} слов в наборе</p>
        </div>
        <Button onClick={openCreate}>
          <Plus aria-hidden className="h-4 w-4" />
          Добавить
        </Button>
      </div>

      {mutationError ? (
        <p className="rounded-md border border-rose-400/40 bg-rose-950/40 p-3 text-sm text-rose-200" role="alert">
          {toUserMessage(mutationError)}
        </p>
      ) : null}

      <div className="surface grid gap-3 rounded-md p-3 md:grid-cols-[1fr_220px]">
        <label className="relative">
          <Search aria-hidden className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input className="pl-9" placeholder="Поиск по слову, определению и переводу" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <Select value={state} onChange={(event) => setState(event.target.value)} aria-label="Фильтр состояния">
          <option value="">Все состояния</option>
          <option value="NEW">Новые</option>
          <option value="LEARNING">Изучаются</option>
          <option value="REVIEW">На повторении</option>
          <option value="MASTERED">Освоены</option>
          <option value="DIFFICULT">Сложные</option>
        </Select>
      </div>

      <div className="hidden overflow-hidden rounded-md border border-slate-700 md:block">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="bg-slate-900 text-slate-300">
            <tr>
              <th className="p-3">Слово</th>
              <th className="p-3">Определение</th>
              <th className="p-3">Перевод</th>
              <th className="p-3">Статус</th>
              <th className="w-32 p-3">Действия</th>
            </tr>
          </thead>
          <tbody>
            {words.data?.data.map((word) => (
              <tr key={word.id} className="border-t border-slate-800">
                <td className="p-3 text-wrap-safe font-semibold">{word.term}</td>
                <td className="p-3 text-wrap-safe text-slate-300">{word.targetDefinition ?? '—'}</td>
                <td className="p-3 text-wrap-safe">{word.baseMeaning}</td>
                <td className="p-3">{learningStateLabel(word.progress?.state)}</td>
                <td className="p-3">
                  <div className="flex gap-1">
                    <Button aria-label={`Редактировать ${word.term}`} variant="ghost" className="px-2" onClick={() => setEditing(word)}>
                      <Edit aria-hidden className="h-4 w-4" />
                    </Button>
                    <Button
                      aria-label={`Удалить ${word.term}`}
                      variant="ghost"
                      className="px-2 text-rose-200"
                      onClick={() => {
                        if (window.confirm(`Удалить "${word.term}"?`)) deleteWord.mutate(word.id);
                      }}
                    >
                      <Trash2 aria-hidden className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:hidden">
        {words.data?.data.map((word) => (
          <article key={word.id} className="surface rounded-md p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-wrap-safe font-semibold">{word.term}</h2>
                <p className="text-wrap-safe text-sm text-slate-300">{word.baseMeaning}</p>
                <p className="mt-1 text-xs text-slate-400">{learningStateLabel(word.progress?.state)}</p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" className="px-2" onClick={() => setEditing(word)} aria-label={`Редактировать ${word.term}`}>
                  <Edit aria-hidden className="h-4 w-4" />
                </Button>
                <Button
                  aria-label={`Удалить ${word.term}`}
                  variant="ghost"
                  className="px-2 text-rose-200"
                  onClick={() => {
                    if (window.confirm(`Удалить "${word.term}"?`)) deleteWord.mutate(word.id);
                  }}
                >
                  <Trash2 aria-hidden className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <Dialog.Root open={editing !== undefined} onOpenChange={(open) => !open && setEditing(undefined)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed inset-x-3 top-6 z-50 max-h-[90vh] overflow-auto rounded-lg border border-slate-700 bg-slate-950 p-5 shadow-xl sm:left-1/2 sm:w-full sm:max-w-3xl sm:-translate-x-1/2">
            <div className="mb-4 flex items-center justify-between gap-3">
              <Dialog.Title className="text-lg font-semibold">{editing ? 'Редактировать слово' : 'Новое слово'}</Dialog.Title>
              <Dialog.Close asChild>
                <Button type="button" variant="ghost" className="px-2" aria-label="Закрыть форму">
                  <X aria-hidden className="h-4 w-4" />
                </Button>
              </Dialog.Close>
            </div>
            {mutationError ? (
              <p className="mb-4 rounded-md border border-rose-400/40 bg-rose-950/40 p-3 text-sm text-rose-200" role="alert">
                {toUserMessage(mutationError)}
              </p>
            ) : null}
            <WordForm
              word={editing ?? undefined}
              topics={topics.data ?? []}
              workspace={workspace.data}
              onSubmit={submitWord}
              isSubmitting={createWord.isPending || updateWord.isPending}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}

function optionalText(value?: string): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

function learningStateLabel(state: NonNullable<Word['progress']>['state'] | undefined): string {
  const labels: Record<string, string> = {
    NEW: 'Новое',
    LEARNING: 'Изучается',
    REVIEW: 'На повторении',
    MASTERED: 'Освоено',
    DIFFICULT: 'Сложное'
  };
  return labels[state ?? 'NEW'] ?? 'Новое';
}
