import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { lazy, Suspense, type ReactNode } from 'react';
import { AuthLayout } from '../layouts/AuthLayout';
import { AppLayout } from '../layouts/AppLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicRoute, ProtectedRoute, PermissionRoute } from './guards';
import { PageLoading } from '../../components/shared/AsyncState';
import { ErrorBoundaryPage, ForbiddenPage, NotFoundPage } from './ErrorPages';

const LoginPage = lazy(() =>
  import('../../features/auth/LoginPage').then((module) => ({ default: module.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../../features/auth/RegisterPage').then((module) => ({ default: module.RegisterPage }))
);
const WorkspacesPage = lazy(() =>
  import('../../features/workspaces/WorkspacesPage').then((module) => ({
    default: module.WorkspacesPage
  }))
);
const NewWorkspacePage = lazy(() =>
  import('../../features/workspaces/NewWorkspacePage').then((module) => ({
    default: module.NewWorkspacePage
  }))
);
const DashboardPage = lazy(() =>
  import('../../features/statistics/DashboardPage').then((module) => ({
    default: module.DashboardPage
  }))
);
const WordsPage = lazy(() =>
  import('../../features/vocabulary/WordsPage').then((module) => ({ default: module.WordsPage }))
);
const CatalogPage = lazy(() =>
  import('../../features/catalog/CatalogPage').then((module) => ({ default: module.CatalogPage }))
);
const TrainingSetupPage = lazy(() =>
  import('../../features/training/TrainingSetupPage').then((module) => ({
    default: module.TrainingSetupPage
  }))
);
const TrainingHubPage = lazy(() =>
  import('../../features/training/TrainingHubPage').then((module) => ({
    default: module.TrainingHubPage
  }))
);
const FlashcardsPage = lazy(() =>
  import('../../features/games/FlashcardsPage').then((module) => ({
    default: module.FlashcardsPage
  }))
);
const MemoryPage = lazy(() =>
  import('../../features/games/MemoryPage').then((module) => ({ default: module.MemoryPage }))
);
const QuizPage = lazy(() =>
  import('../../features/games/QuizPage').then((module) => ({ default: module.QuizPage }))
);
const MatchingPage = lazy(() =>
  import('../../features/games/MatchingPage').then((module) => ({ default: module.MatchingPage }))
);
const ReviewsPage = lazy(() =>
  import('../../features/reviews/ReviewsPage').then((module) => ({ default: module.ReviewsPage }))
);
const StatisticsPage = lazy(() =>
  import('../../features/statistics/StatisticsPage').then((module) => ({
    default: module.StatisticsPage
  }))
);
const AdminUsersPage = lazy(() =>
  import('../../features/admin/AdminUsersPage').then((module) => ({
    default: module.AdminUsersPage
  }))
);
const AdminUserPage = lazy(() =>
  import('../../features/admin/AdminUserPage').then((module) => ({ default: module.AdminUserPage }))
);
const AdminWordsPage = lazy(() =>
  import('../../features/admin/AdminWordsPage').then((module) => ({
    default: module.AdminWordsPage
  }))
);

function withSuspense(element: ReactNode) {
  return <Suspense fallback={<PageLoading />}>{element}</Suspense>;
}

const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/workspaces" replace /> },
  {
    element: <PublicRoute />,
    errorElement: <ErrorBoundaryPage />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: withSuspense(<LoginPage />) },
          { path: '/register', element: withSuspense(<RegisterPage />) }
        ]
      }
    ]
  },
  {
    element: <ProtectedRoute />,
    errorElement: <ErrorBoundaryPage />,
    children: [
      { path: '/workspaces', element: withSuspense(<WorkspacesPage />) },
      { path: '/workspaces/new', element: withSuspense(<NewWorkspacePage />) },
      { path: '/w', element: <Navigate to="/workspaces" replace /> },
      {
        path: '/w/:workspaceId',
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard', element: withSuspense(<DashboardPage />) },
          { path: 'words', element: withSuspense(<WordsPage />) },
          { path: 'catalog', element: withSuspense(<CatalogPage />) },
          { path: 'train', element: withSuspense(<TrainingSetupPage />) },
          { path: 'train/:sessionId', element: withSuspense(<TrainingHubPage />) },
          { path: 'reviews', element: withSuspense(<ReviewsPage />) },
          { path: 'statistics', element: withSuspense(<StatisticsPage />) },
          { path: 'games/:roundId/flashcards', element: withSuspense(<FlashcardsPage />) },
          { path: 'games/:roundId/memory', element: withSuspense(<MemoryPage />) },
          { path: 'games/:roundId/quiz', element: withSuspense(<QuizPage />) },
          { path: 'games/:roundId/matching', element: withSuspense(<MatchingPage />) }
        ]
      },
      {
        element: <PermissionRoute permission="admin.users.read.any" />,
        children: [
          {
            path: '/admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <Navigate to="users" replace /> },
              { path: 'users', element: withSuspense(<AdminUsersPage />) },
              { path: 'users/:userId', element: withSuspense(<AdminUserPage />) },
              {
                path: 'users/:userId/workspaces/:workspaceId/words',
                element: withSuspense(<AdminWordsPage />)
              }
            ]
          }
        ]
      }
    ]
  },
  { path: '/403', element: <ForbiddenPage /> },
  { path: '*', element: <NotFoundPage /> }
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
