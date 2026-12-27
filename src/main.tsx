import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary';
import {log} from './utils/logger';
import './index.css';

window.addEventListener('error', (event) =>
  log('error', 'window.error', {error: event.error ?? event.message})
);
window.addEventListener('unhandledrejection', (event) =>
  log('error', 'window.unhandled_rejection', {error: event.reason})
);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary
    area="app"
    fallback={
      <div role="alert" className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="font-headline text-headline-md">Something went wrong</h1>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm"
        >
          Reload the page
        </button>
      </div>
    }
  >
    <App />
  </ErrorBoundary>
);
