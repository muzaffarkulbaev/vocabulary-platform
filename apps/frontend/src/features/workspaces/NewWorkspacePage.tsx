import { useNavigate } from 'react-router-dom';
import { useCreateWorkspace, useLanguages } from '../../api/client/hooks';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { WorkspaceForm, type WorkspaceFormValues } from './WorkspaceForm';
import { saveActiveWorkspace } from './workspaceStorage';

export function NewWorkspacePage() {
  const navigate = useNavigate();
  const languages = useLanguages();
  const createWorkspace = useCreateWorkspace();

  if (languages.isLoading) return <PageLoading />;
  if (languages.isError) return <ErrorState error={languages.error} onRetry={() => void languages.refetch()} />;

  async function onSubmit(values: WorkspaceFormValues) {
    const name = values.name?.trim();
    const workspace = await createWorkspace.mutateAsync({
      ...values,
      name: name || undefined
    });
    saveActiveWorkspace(workspace.id);
    navigate(`/w/${workspace.id}/dashboard`, { replace: true });
  }

  return (
    <section className="mx-auto max-w-2xl">
      <div className="mb-5">
        <h1 className="text-2xl font-bold">Новый workspace</h1>
        <p className="text-sm text-slate-300">Языковую пару нельзя изменить после создания, чтобы не смешать словари.</p>
      </div>
      <div className="surface rounded-md p-5">
        <WorkspaceForm languages={languages.data ?? []} onSubmit={onSubmit} isSubmitting={createWorkspace.isPending} />
        {createWorkspace.isError ? <p className="mt-4 text-sm text-rose-300">{createWorkspace.error.message}</p> : null}
      </div>
    </section>
  );
}
