import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import { useBatchStore } from './store/batchStore.ts';
import { useImageStore } from './store/imageStore.ts';

// A deploy replaces the hashed files an open tab still refers to. With nothing to
// lose, reload into the new version; otherwise the error boundary lets the user choose.
window.addEventListener('vite:preloadError', () => {
  const RELOADED_AT = 'zippix:reloaded-at';
  const hasWork = useImageStore.getState().originalImage || useBatchStore.getState().items.length;
  // Reloading didn't help a moment ago, so don't loop
  const justReloaded = Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 30_000;
  if (hasWork || justReloaded) return;
  sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
