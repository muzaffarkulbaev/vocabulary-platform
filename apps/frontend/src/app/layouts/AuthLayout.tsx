import { Outlet } from 'react-router-dom';
import { NetworkBanner } from '../../components/shared/NetworkBanner';

export function AuthLayout() {
  return (
    <div className="min-h-screen">
      <NetworkBanner />
      <main className="grid min-h-screen place-items-center px-4 py-10">
        <section className="elevated w-full max-w-md rounded-lg p-6 sm:p-8">
          <div className="mb-7">
            <p className="text-sm font-semibold text-cyan-200">Vocabulary Platform</p>
            <h1 className="mt-2 text-2xl font-bold">
              Учите слова в рабочих языковых пространствах
            </h1>
          </div>
          <Outlet />
        </section>
      </main>
    </div>
  );
}
