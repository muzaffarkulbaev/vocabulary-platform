import { Shield } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { NetworkBanner } from '../../components/shared/NetworkBanner';

export function AdminLayout() {
  return (
    <div className="min-h-screen">
      <NetworkBanner />
      <header className="border-b border-slate-800 bg-slate-950 px-4 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <Link to="/workspaces" className="text-sm text-cyan-200">
            К приложению
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Shield aria-hidden className="h-4 w-4" />
            Read-only admin
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
