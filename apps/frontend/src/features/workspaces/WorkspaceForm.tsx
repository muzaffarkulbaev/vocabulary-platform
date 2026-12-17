import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Language, Workspace } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Field, Input, Select } from '../../components/ui/Form';

const schema = z
  .object({
    learningLanguageCode: z.string().min(1, 'Выберите язык'),
    baseLanguageCode: z.string().min(1, 'Выберите язык'),
    name: z.string().trim().max(120).optional(),
    isDefault: z.boolean().optional()
  })
  .refine((value) => value.learningLanguageCode !== value.baseLanguageCode, {
    path: ['baseLanguageCode'],
    message: 'Языки не должны совпадать'
  });

export type WorkspaceFormValues = z.infer<typeof schema>;

export function WorkspaceForm({
  languages,
  workspace,
  onSubmit,
  isSubmitting
}: {
  languages: Language[];
  workspace?: Workspace;
  onSubmit: (values: WorkspaceFormValues) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<WorkspaceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: workspace
      ? {
          learningLanguageCode: workspace.learningLanguageCode,
          baseLanguageCode: workspace.baseLanguageCode,
          name: workspace.name ?? '',
          isDefault: workspace.isDefault
        }
      : { isDefault: false }
  });

  return (
    <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
      <Field label="Я изучаю" error={errors.learningLanguageCode?.message}>
        <Select disabled={Boolean(workspace)} {...register('learningLanguageCode')}>
          <option value="">Выберите язык</option>
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {language.englishName} / {language.nativeName} {language.script ? `(${language.script})` : ''} · {language.code}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Я знаю" error={errors.baseLanguageCode?.message}>
        <Select disabled={Boolean(workspace)} {...register('baseLanguageCode')}>
          <option value="">Выберите язык</option>
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {language.englishName} / {language.nativeName} {language.script ? `(${language.script})` : ''} · {language.code}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Название" error={errors.name?.message}>
        <Input placeholder="Например: English → Русский" {...register('name')} />
      </Field>
      {!workspace ? (
        <label className="flex items-center gap-3 text-sm text-slate-200">
          <input type="checkbox" className="h-4 w-4" {...register('isDefault')} />
          Сделать workspace основным
        </label>
      ) : null}
      <Button type="submit" isLoading={isSubmitting}>
        {workspace ? 'Сохранить' : 'Создать'}
      </Button>
    </form>
  );
}
