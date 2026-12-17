import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Topic, Word, Workspace } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';

const schema = z.object({
  term: z.string().trim().min(1, 'Введите слово').max(240),
  targetDefinition: z.string().trim().optional(),
  baseMeaning: z.string().trim().min(1, 'Введите значение').max(1000),
  exampleTarget: z.string().trim().optional(),
  exampleBase: z.string().trim().optional(),
  partOfSpeech: z.string().trim().optional(),
  pronunciation: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  topicId: z.string().optional(),
  pinyin: z.string().trim().optional()
});

export type WordFormValues = z.infer<typeof schema>;

export function WordForm({
  word,
  topics,
  workspace,
  onSubmit,
  isSubmitting
}: {
  word?: Word;
  topics: Topic[];
  workspace?: Workspace;
  onSubmit: (values: WordFormValues) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const showPinyin = workspace?.learningLanguageCode === 'zh-Hans' || workspace?.learningLanguageCode === 'zh-Hant';
  const form = useForm<WordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: word
      ? {
          term: word.term,
          targetDefinition: word.targetDefinition ?? '',
          baseMeaning: word.baseMeaning,
          exampleTarget: word.exampleTarget ?? '',
          exampleBase: word.exampleBase ?? '',
          partOfSpeech: word.partOfSpeech ?? '',
          pronunciation: word.pronunciation ?? '',
          notes: word.notes ?? '',
          topicId: word.topic?.id ?? '',
          pinyin: typeof word.metadata?.pinyin === 'string' ? word.metadata.pinyin : ''
        }
      : {}
  });

  return (
    <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Слово (${workspace?.learningLanguageCode ?? ''})`} error={form.formState.errors.term?.message}>
          <Input {...form.register('term')} lang={workspace?.learningLanguageCode} />
        </Field>
        <Field label={`Перевод (${workspace?.baseLanguageCode ?? ''})`} error={form.formState.errors.baseMeaning?.message}>
          <Input {...form.register('baseMeaning')} lang={workspace?.baseLanguageCode} />
        </Field>
      </div>
      <Field label={`Определение (${workspace?.learningLanguageCode ?? ''})`} error={form.formState.errors.targetDefinition?.message}>
        <Input {...form.register('targetDefinition')} lang={workspace?.learningLanguageCode} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Пример (${workspace?.learningLanguageCode ?? ''})`} error={form.formState.errors.exampleTarget?.message}>
          <Input {...form.register('exampleTarget')} lang={workspace?.learningLanguageCode} />
        </Field>
        <Field label={`Перевод примера (${workspace?.baseLanguageCode ?? ''})`} error={form.formState.errors.exampleBase?.message}>
          <Input {...form.register('exampleBase')} lang={workspace?.baseLanguageCode} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Часть речи">
          <Input {...form.register('partOfSpeech')} />
        </Field>
        <Field label="Произношение">
          <Input {...form.register('pronunciation')} />
        </Field>
        <Field label="Тема">
          <Select {...form.register('topicId')}>
            <option value="">Без темы</option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.title}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {showPinyin ? (
        <Field label="Пиньинь">
          <Input {...form.register('pinyin')} />
        </Field>
      ) : null}
      <Field label="Заметки">
        <Textarea {...form.register('notes')} />
      </Field>
      <Button type="submit" isLoading={isSubmitting}>
        {word ? 'Сохранить слово' : 'Добавить слово'}
      </Button>
    </form>
  );
}
