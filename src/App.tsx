import { Suspense } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ChunkErrorBoundary } from './components/ChunkErrorBoundary';
import { Loading } from './components/Loading';
import { HomePage } from './pages/HomePage';
import { GamePage, LogsPage } from './routes';

function AppRoutes() {
  const { pathname } = useLocation();
  return (
    // resetKey: navigating elsewhere clears a load error.
    <ChunkErrorBoundary resetKey={pathname}>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/game/:id" element={<GamePage />} />
          <Route path="/logs" element={<LogsPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Suspense>
    </ChunkErrorBoundary>
  );
}

export function App() {
  return (
    <HashRouter>
      <nav className="topnav">
        <NavLink to="/" end className="brand">🧠 Brain Games</NavLink>
        <span className="spacer" />
        <NavLink to="/" end>Games</NavLink>
        <NavLink to="/logs" onMouseEnter={LogsPage.preload} onFocus={LogsPage.preload}>Logs</NavLink>
      </nav>
      <div className="container">
        <AppRoutes />
      </div>
    </HashRouter>
  );
}
