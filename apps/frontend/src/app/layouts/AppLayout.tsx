import {
  BarChart3,
  BookOpen,
  BookText,
  Brain,
  ChevronDown,
  Dumbbell,
  Home,
  LogOut,
  Plus,
  RotateCcw,
  Shield
} from 'lucide-react';
import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useOverviewStats, useWorkspace, useWorkspaces } from '../../api/client/hooks';
import { NetworkBanner } from '../../components/shared/NetworkBanner';
import { PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../providers/AuthProvider';
import { saveActiveWorkspace } from '../../features/workspaces/workspaceStorage';
import type { Workspace } from '../../api/types';

const navItems = [
  { to: 'dashboard', label: 'Обзор', icon: Home },
  { to: 'words', label: 'Мои слова', icon: BookText },
  { to: 'catalog', label: 'Базовый словарь', icon: BookOpen },
  { to: 'train', label: 'Тренировка', icon: Dumbbell },
  { to: 'reviews', label: 'Повторение', icon: RotateCcw },
  { to: 'statistics', label: 'Статистика', icon: BarChart3 }
];

export function AppLayout() {
  const { workspaceId = '' } = useParams();
  const navigate = useNavigate();
  const { user, logout, logoutAll, hasPermission } = useAuth();
  const { data: workspaces = [], isLoading } = useWorkspaces();
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: overview } = useOverviewStats(workspaceId);

  if (isLoading) return <PageLoading label="Загрузка рабочих пространств" />;

  return (
    <div className="min-h-screen">
      <a className="skip-link" href="#main-content">
        К основному содержимому
      </a>
      <NetworkBanner />
      <div className="grid min-h-screen lg:grid-cols-[280px_1fr]">
        <aside className="hidden border-r border-slate-800 bg-slate-950/55 p-4 lg:block">
          <WorkspaceSwitcher
            workspace={workspace}
            workspaces={workspaces}
            onCreate={() => navigate('/workspaces/new')}
            onSelect={(id) => {
              saveActiveWorkspace(id);
              navigate(`/w/${id}/dashboard`);
            }}
          />
          <nav className="mt-6 grid gap-1" aria-label="Основная навигация">
            {navItems.map((item) => (
              <NavItem key={item.to} item={item} workspaceId={workspaceId} />
            ))}
            {hasPermission('admin.users.read.any') ? (
              <NavLink
                to="/admin/users"
                className={({ isActive }) =>
                  `mt-4 flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium ${isActive ? 'bg-cyan-300 text-slate-950' : 'text-slate-200 hover:bg-slate-800'}`
                }
              >
                <Shield aria-hidden className="h-4 w-4" />
                Admin
              </NavLink>
            ) : null}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur lg:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-slate-400">{workspaceLabel(workspace)}</p>
                <h1 className="truncate text-base font-semibold sm:text-lg">
                  {workspace?.name ||
                    `${workspace?.learningLanguageCode ?? ''} → ${workspace?.baseLanguageCode ?? ''}`}
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="hidden sm:inline-flex"
                  onClick={() => navigate(`/w/${workspaceId}/reviews`)}
                >
                  <Brain aria-hidden className="h-4 w-4" />
                  {overview?.dueNow ?? 0}
                </Button>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <Button type="button" variant="ghost" aria-label="Меню аккаунта">
                      {user?.fullName ?? 'Account'}
                      <ChevronDown aria-hidden className="h-4 w-4" />
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content className="z-50 min-w-56 rounded-md border border-slate-700 bg-slate-900 p-2 shadow-xl">
                    <DropdownMenu.Label className="px-2 py-1 text-xs text-slate-400">
                      {user?.email}
                    </DropdownMenu.Label>
                    <DropdownMenu.Item
                      className="cursor-pointer rounded px-2 py-2 text-sm hover:bg-slate-800"
                      onSelect={() => void logoutAll()}
                    >
                      Выйти на всех устройствах
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      className="cursor-pointer rounded px-2 py-2 text-sm hover:bg-slate-800"
                      onSelect={() => void logout()}
                    >
                      <LogOut aria-hidden className="mr-2 inline h-4 w-4" />
                      Выйти
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Root>
              </div>
            </div>
          </header>

          <main id="main-content" className="min-w-0 flex-1 px-4 pb-24 pt-5 lg:px-8 lg:pb-8">
            <Outlet />
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-800 bg-slate-950/95 px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
            {navItems.slice(0, 5).map((item) => (
              <NavLink
                key={item.to}
                to={`/w/${workspaceId}/${item.to}`}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'text-cyan-200' : 'text-slate-400'}`
                }
              >
                <item.icon aria-hidden className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}

function WorkspaceSwitcher({
  workspace,
  workspaces,
  onCreate,
  onSelect
}: {
  workspace?: Workspace;
  workspaces: Workspace[];
  onCreate: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <p className="text-xs font-semibold uppercase text-slate-500">Workspace</p>
      <div className="flex gap-2">
        <select
          className="min-h-11 min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 text-sm"
          value={workspace?.id ?? ''}
          onChange={(event) => onSelect(event.target.value)}
          aria-label="Выбрать workspace"
        >
          {workspaces.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name || `${item.learningLanguageCode} → ${item.baseLanguageCode}`}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="secondary"
          className="shrink-0 px-3"
          aria-label="Добавить workspace"
          title="Добавить workspace"
          onClick={onCreate}
        >
          <Plus aria-hidden className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function NavItem({ item, workspaceId }: { item: (typeof navItems)[number]; workspaceId: string }) {
  return (
    <NavLink
      to={`/w/${workspaceId}/${item.to}`}
      className={({ isActive }) =>
        `flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium ${isActive ? 'bg-cyan-300 text-slate-950' : 'text-slate-200 hover:bg-slate-800'}`
      }
    >
      <item.icon aria-hidden className="h-4 w-4" />
      {item.label}
    </NavLink>
  );
}

function workspaceLabel(workspace?: Workspace) {
  if (!workspace) return 'Workspace';
  return `${workspace.learningLanguageCode} → ${workspace.baseLanguageCode}`;
}
