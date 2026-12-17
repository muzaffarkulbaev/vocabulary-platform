import { Link, useParams } from 'react-router-dom';
import { useAdminWords } from '../../api/client/hooks';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';

export function AdminWordsPage() {
  const { userId = '', workspaceId = '' } = useParams();
  const words = useAdminWords(userId, workspaceId, { limit: 50, offset: 0 });
  if (words.isLoading) return <PageLoading />;
  if (words.isError) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  return (
    <section className="grid gap-5">
      <div>
        <Link className="text-sm text-cyan-200" to={`/admin/users/${userId}`}>← User</Link>
        <h1 className="mt-2 text-2xl font-bold">Workspace words</h1>
        <p className="text-sm text-slate-300">Read-only view. Write controls intentionally absent.</p>
      </div>
      <div className="grid gap-2">
        {words.data?.data.map((word) => (
          <article key={word.id} className="surface rounded-md p-4">
            <h2 className="text-wrap-safe font-semibold">{word.term}</h2>
            <p className="text-wrap-safe text-sm text-slate-300">{word.baseMeaning}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
