import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore registration failures on unsupported contexts
    });
  });
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] p-6 text-[#1E2528] dark:bg-[#14191C] dark:text-[#F8F5EE]">
          <div className="max-w-md rounded-2xl border border-[#A61C28]/25 bg-white p-6 shadow-lg dark:border-white/15 dark:bg-[#242C30]">
            <h1 className="text-lg font-extrabold text-[#A61C28] dark:text-[#F2B705]">
              7080 Foods &amp; Bakery
            </h1>
            <p className="mt-2 text-xs text-stone-600 dark:text-stone-300">
              A runtime error prevented the app from loading:
            </p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-stone-100 p-3 text-[11px] text-[#1E2528] dark:bg-[#14191C] dark:text-[#F8F5EE]">
              {this.state.error.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-[#A61C28] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#8B1520]"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
