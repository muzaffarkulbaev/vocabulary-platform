import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/global.css';
import { AppProviders } from './app/providers/AppProviders';
import { AppRouter } from './app/router/AppRouter';
import { recoverFromStaleChunk } from './app/router/chunkRecovery';

window.addEventListener('vite:preloadError', (event) => {
  if (recoverFromStaleChunk(event.payload)) {
    event.preventDefault();
  }
});

async function enableMsw() {
  if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true') {
    const { worker } = await import('./test/mocks/browser');
    await worker.start({ onUnhandledRequest: 'bypass' });
  }
}

await enableMsw();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AppProviders>
      <AppRouter />
    </AppProviders>
  </React.StrictMode>
);
