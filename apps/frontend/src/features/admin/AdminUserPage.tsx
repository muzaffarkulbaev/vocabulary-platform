import { Link, useParams } from 'react-router-dom';
import { useAdminUser, useAdminWorkspaces } from '../../api/client/hooks';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';

export function AdminUserPage() {
  const { userId = '' } = useParams();
  const user = useAdminUser(userId);
  const workspaces = useAdminWorkspaces(userId);
  if (user.isLoading || workspaces.isLoading) return <PageLoading />;
  if (user.isError) return <ErrorState error={user.error} onRetry={() => void user.refetch()} />;
  return (
    <section className="grid gap-5">
      <div>
        <Link className="text-sm text-cyan-200" to="/admin/users">← Users</Link>
        <h1 className="mt-2 text-2xl font-bold">{user.data?.fullName}</h1>
        <p className="text-sm text-slate-300">{user.data?.email} · {user.data?.status}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {workspaces.data?.map((workspace) => (
          <article key={workspace.id} className="surface rounded-md p-4">
            <h2 className="font-semibold">{workspace.name || `${workspace.learningLanguageCode} → ${workspace.baseLanguageCode}`}</h2>
            <p className="text-sm text-slate-400">{workspace.learningLanguageCode} → {workspace.baseLanguageCode}</p>
            <Link className="mt-3 inline-flex text-sm font-semibold text-cyan-200" to={`/admin/users/${userId}/workspaces/${workspace.id}/words`}>
              Смотреть слова
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
