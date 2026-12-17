import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { toUserMessage } from '../../api/client/errors';

export function PageLoading({ label = 'Загрузка' }: { label?: string }) {
  return (
    <div className="grid min-h-64 place-items-center rounded-md border border-slate-700 bg-slate-900/40 p-6 text-slate-300">
      <div
        className="h-16 w-full max-w-md animate-pulse rounded-md bg-slate-800"
        aria-label={label}
      />
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const requestId =
    typeof error === 'object' && error && 'requestId' in error ? String(error.requestId) : null;
  return (
    <div className="surface grid gap-3 rounded-md p-5" role="alert">
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden className="mt-0.5 h-5 w-5 text-amber-300" />
        <div>
          <h2 className="text-base font-semibold">Не удалось загрузить данные</h2>
          <p className="text-sm text-slate-300">{toUserMessage(error)}</p>
          {requestId ? <p className="mt-1 text-xs text-slate-400">requestId: {requestId}</p> : null}
        </div>
      </div>
      {onRetry ? (
        <Button type="button" variant="secondary" className="w-fit" onClick={onRetry}>
          <RefreshCw aria-hidden className="h-4 w-4" />
          Повторить
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action
}: {
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface grid gap-3 rounded-md p-6 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mx-auto max-w-xl text-sm text-slate-300">{text}</p>
      {action ? <div className="flex justify-center">{action}</div> : null}
    </div>
  );
}
