import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Permission } from '../../api/types';
import { PageLoading } from '../../components/shared/AsyncState';
import { useAuth } from '../providers/AuthProvider';

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageLoading label="Проверка сессии" />;
  if (status !== 'authenticated') {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return <Outlet />;
}

export function PublicRoute() {
  const { status } = useAuth();
  if (status === 'loading') return <PageLoading label="Проверка сессии" />;
  if (status === 'authenticated') return <Navigate to="/workspaces" replace />;
  return <Outlet />;
}

export function PermissionRoute({ permission }: { permission: Permission }) {
  const { hasPermission } = useAuth();
  if (!hasPermission(permission)) return <Navigate to="/403" replace />;
  return <Outlet />;
}
