import { Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useAdminUsers } from '../../api/client/hooks';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Input } from '../../components/ui/Form';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';

export function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search);
  const query = useAdminUsers({ search: debounced || undefined, limit: 30, offset: 0 });
  if (query.isLoading) return <PageLoading />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return (
    <section className="grid gap-5">
      <div>
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-sm text-slate-300">Read-only directory. Пароли и refresh sessions не отображаются.</p>
      </div>
      <label className="relative max-w-xl">
        <Search aria-hidden className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
        <Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users" />
      </label>
      <div className="overflow-hidden rounded-md border border-slate-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900 text-slate-300">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Status</th>
              <th className="p-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {query.data?.data.map((user) => (
              <tr key={user.id} className="border-t border-slate-800">
                <td className="p-3">
                  <Link className="font-semibold text-cyan-200" to={`/admin/users/${user.id}`}>
                    {user.fullName}
                  </Link>
                </td>
                <td className="p-3">{user.email}</td>
                <td className="p-3">{user.status}</td>
                <td className="p-3">{new Date(user.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
