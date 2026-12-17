import { useEffect, useState } from 'react';

export function NetworkBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (online) return null;
  return (
    <div className="border-b border-amber-400/40 bg-amber-300 px-4 py-2 text-center text-sm font-semibold text-slate-950">
      Нет соединения. Изменения и ответы будут недоступны до восстановления сети.
    </div>
  );
}
