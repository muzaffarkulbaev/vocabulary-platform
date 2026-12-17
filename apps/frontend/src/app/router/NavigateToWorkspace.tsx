import { Navigate } from 'react-router-dom';
import { useWorkspaces } from '../../api/client/hooks';
import { EmptyState, ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import {
  getActiveWorkspace,
  saveActiveWorkspace
} from '../../features/workspaces/workspaceStorage';

export function NavigateToWorkspace() {
  const query = useWorkspaces();
  if (query.isLoading) return <PageLoading />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const workspaces = query.data ?? [];
  if (workspaces.length === 0) {
    return (
      <EmptyState
        title="Создайте первое языковое пространство"
        text="Выберите язык, который изучаете, и язык, который уже знаете."
        action={
          <Button onClick={() => (window.location.href = '/workspaces/new')}>
            Создать workspace
          </Button>
        }
      />
    );
  }
  const saved = getActiveWorkspace();
  const target =
    workspaces.find((workspace) => workspace.id === saved) ??
    workspaces.find((workspace) => workspace.isDefault) ??
    workspaces[0];
  saveActiveWorkspace(target.id);
  return <Navigate to={`/w/${target.id}/dashboard`} replace />;
}
