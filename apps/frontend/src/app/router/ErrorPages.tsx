import { useEffect } from 'react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { isChunkLoadError, recoverFromStaleChunk } from './chunkRecovery';

export function ErrorBoundaryPage() {
  const error = useRouteError();
  const staleChunk = isChunkLoadError(error);

  useEffect(() => {
    recoverFromStaleChunk(error);
  }, [error]);

  const message = isRouteErrorResponse(error)
    ? error.statusText
    : error instanceof Error
      ? error.message
      : 'Unexpected error';
  return (
    <ErrorShell
      title="Ошибка приложения"
      text={staleChunk ? 'Приложение обновилось. Перезагрузите страницу.' : message}
      reload={staleChunk}
    />
  );
}

export function ForbiddenPage() {
  return <ErrorShell title="403" text="Недостаточно прав для просмотра этого раздела." />;
}

export function NotFoundPage() {
  return <ErrorShell title="404" text="Страница не найдена." />;
}

function ErrorShell({
  title,
  text,
  reload = false
}: {
  title: string;
  text: string;
  reload?: boolean;
}) {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <section className="surface max-w-md rounded-md p-6 text-center">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-slate-300">{text}</p>
        {reload ? (
          <Button className="mt-5" onClick={() => window.location.reload()}>
            Обновить приложение
          </Button>
        ) : (
          <Link to="/workspaces">
            <Button className="mt-5">На главную</Button>
          </Link>
        )}
      </section>
    </main>
  );
}
