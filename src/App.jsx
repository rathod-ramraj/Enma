import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { HomeInfoProvider } from './context/HomeInfoContext';
import { AmbientProvider } from './context/AmbientContext';
import { CATEGORY_ROUTES } from './lib/constants';
import { TopBar } from './components/TopBar';
import { Footer } from './components/Footer';
import { Dock } from './components/Dock';
import { SpotlightSearch } from './components/SpotlightSearch';
import { HoverCard } from './components/HoverCard';
import { ScrollProgress } from './components/ScrollProgress';
import { Toast } from './components/Toast';
import { CustomCursor } from './components/CustomCursor';
import { SplashIntro } from './components/SplashIntro';
import { LensFilter } from './components/LensFilter';
import { Spinner } from './components/UI';
import HomePage from './pages/HomePage';
import { ErrorPage } from './pages/ErrorPage';

const DetailPage = React.lazy(() => import('./pages/DetailPage'));
const WatchPage = React.lazy(() => import('./pages/WatchPage'));
const BrowsePage = React.lazy(() => import('./pages/BrowsePage'));
const LibraryPage = React.lazy(() => import('./pages/LibraryPage'));
const AuthPage = React.lazy(() => import('./pages/AuthPage'));
const SchedulePage = React.lazy(() => import('./pages/SchedulePage'));
const ChartsPage = React.lazy(() => import('./pages/ChartsPage'));
const CastPage = React.lazy(() => import('./pages/CastPage'));
const ShufflePage = React.lazy(() => import('./pages/ShufflePage'));
const CategoryPage = React.lazy(() =>
  import('./pages/ListingPages').then((m) => ({ default: m.CategoryPage }))
);
const AZPage = React.lazy(() =>
  import('./pages/ListingPages').then((m) => ({ default: m.AZPage }))
);
const ProducerPage = React.lazy(() =>
  import('./pages/ListingPages').then((m) => ({ default: m.ProducerPage }))
);
const SearchPage = React.lazy(() =>
  import('./pages/ListingPages').then((m) => ({ default: m.SearchPage }))
);

const SPLASH_KEY = 'enma-splash-seen';

function PaceProgressLoader() {
  useEffect(() => {
    const id = 'pace-js-script';
    if (document.getElementById(id)) return;
    const s = document.createElement('script');
    s.id = id;
    s.src = 'https://cdn.jsdelivr.net/npm/pace-js@latest/pace.min.js';
    s.async = true;
    s.defer = true;
    document.body.appendChild(s);
  }, []);
  return null;
}

function AppShell() {
  const location = useLocation();
  const [showSplash, setShowSplash] = useState(() => !sessionStorage.getItem(SPLASH_KEY));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const onSplashFinish = useCallback(() => {
    sessionStorage.setItem(SPLASH_KEY, '1');
    setShowSplash(false);
  }, []);

  return (
    <AuthProvider>
      <HomeInfoProvider>
        <AmbientProvider>
          <TopBar />
          <div key={location.pathname} className="page-in">
            <Suspense
              fallback={
                <div className="min-h-[100svh] grid place-items-center">
                  <Spinner size={26} />
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/home" element={<HomePage />} />
                <Route path="/browse" element={<BrowsePage />} />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/signup" element={<AuthPage mode="signup" />} />
                <Route path="/profile" element={<LibraryPage />} />
                <Route path="/watch/:id" element={<WatchPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/az-list" element={<AZPage />} />
                <Route path="/az-list/:letter" element={<AZPage />} />
                <Route path="/producer/:id" element={<ProducerPage />} />
                <Route path="/genre/:genre" element={<CategoryPage />} />
                {CATEGORY_ROUTES.filter((r) => !r.startsWith('genre/')).map((path) => (
                  <Route key={path} path={`/${path}`} element={<CategoryPage path={path} />} />
                ))}
                <Route path="/random" element={<ShufflePage />} />
                <Route path="/schedule" element={<SchedulePage />} />
                <Route path="/top-10" element={<ChartsPage />} />
                <Route path="/cast/:id" element={<CastPage />} />
                <Route path="/404-not-found-page" element={<ErrorPage code="404" />} />
                <Route path="/error-page" element={<ErrorPage />} />
                <Route path="/outage" element={<ErrorPage code="outage" />} />
                <Route path="/:id" element={<DetailPage />} />
                <Route path="*" element={<ErrorPage code="404" />} />
              </Routes>
            </Suspense>
            <Footer />
          </div>
          <Dock />
          <SpotlightSearch />
          <HoverCard />
          <ScrollProgress />
          <Toast />
          <CustomCursor />
          <AnimatePresence>{showSplash && <SplashIntro onFinish={onSplashFinish} />}</AnimatePresence>
          <LensFilter />
          <PaceProgressLoader />
        </AmbientProvider>
      </HomeInfoProvider>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <LanguageProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </LanguageProvider>
    </HelmetProvider>
  );
}
