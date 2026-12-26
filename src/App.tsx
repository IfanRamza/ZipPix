import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LoadError } from '@/components/LoadError';
import { PageLoading } from '@/components/LoadingSpinner';
import { PageShell } from '@/components/PageShell';
import { Suspense, lazy } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

// Lazy load page components
const HomePage = lazy(() =>
  import('./pages/HomePage').then((module) => ({
    default: module.HomePage,
  })),
);
const BatchPage = lazy(() =>
  import('./pages/BatchPage').then((module) => ({
    default: module.BatchPage,
  })),
);
const PrivacyPolicy = lazy(() =>
  import('./pages/PrivacyPolicy').then((module) => ({
    default: module.PrivacyPolicy,
  })),
);
const TermsOfService = lazy(() =>
  import('./pages/TermsOfService').then((module) => ({
    default: module.TermsOfService,
  })),
);

const App = () => {
  const { pathname } = useLocation();

  return (
    // Keyed by page: going back to one that works leaves the error behind
    <ErrorBoundary
      key={pathname}
      fallback={
        <PageShell>
          <LoadError />
        </PageShell>
      }
    >
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path='/' element={<HomePage />} />
          <Route path='/batch' element={<BatchPage />} />
          <Route path='/privacy' element={<PrivacyPolicy />} />
          <Route path='/terms' element={<TermsOfService />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

export default App;
