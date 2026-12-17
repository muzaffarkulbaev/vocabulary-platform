import { Plus, Star, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useDeleteWorkspace, useSetDefaultWorkspace, useWorkspaces } from '../../api/client/hooks';
import { EmptyState, ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { saveActiveWorkspace } from './workspaceStorage';

export function WorkspacesPage() {
  const navigate = useNavigate();
  const query = useWorkspaces();
  const setDefault = useSetDefaultWorkspace();
  const remove = useDeleteWorkspace();

  if (query.isLoading) return <PageLoading />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const workspaces = query.data ?? [];
  const mutationError = setDefault.error ?? remove.error;
  if (workspaces.length === 0) {
    return (
      <EmptyState
        title="Нет workspace"
        text="Создайте первую языковую пару, чтобы добавить слова и открыть каталог."
        action={
          <Link to="/workspaces/new">
            <Button>
              <Plus aria-hidden className="h-4 w-4" />
              Создать
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <section className="mx-auto grid w-full max-w-5xl gap-5 px-4 pt-14 sm:pt-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Workspaces</h1>
          <p className="text-sm text-slate-300">Выберите активную языковую пару или создайте новую.</p>
        </div>
        <Link to="/workspaces/new">
          <Button>
            <Plus aria-hidden className="h-4 w-4" />
            Новый workspace
          </Button>
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {workspaces.map((workspace) => (
          <article key={workspace.id} className="surface grid gap-4 rounded-md p-4">
            <div>
              <h2 className="text-lg font-semibold text-wrap-safe">{workspace.name || `${workspace.learningLanguageCode} → ${workspace.baseLanguageCode}`}</h2>
              <p className="text-sm text-slate-400">
                {workspace.learningLanguageCode} → {workspace.baseLanguageCode}
                {workspace.isDefault ? ' · default' : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => {
                  saveActiveWorkspace(workspace.id);
                  navigate(`/w/${workspace.id}/dashboard`);
                }}
              >
                Открыть
              </Button>
              <Button type="button" variant="secondary" onClick={() => setDefault.mutate(workspace.id)} disabled={workspace.isDefault}>
                <Star aria-hidden className="h-4 w-4" />
                Default
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  if (window.confirm(`Удалить workspace "${workspace.name || workspace.learningLanguageCode}"? Личные слова и прогресс станут недоступны.`)) {
                    remove.mutate(workspace.id);
                  }
                }}
              >
                <Trash2 aria-hidden className="h-4 w-4" />
                Удалить
              </Button>
            </div>
          </article>
        ))}
      </div>
      {mutationError ? (
        <p className="rounded-md border border-rose-400/40 bg-rose-950/40 p-3 text-sm text-rose-200" role="alert">
          {mutationError.message}
        </p>
      ) : null}
    </section>
  );
}
