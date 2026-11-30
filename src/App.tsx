import { HashRouter, NavLink, Route, Routes } from 'react-router-dom';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { LogsPage } from './pages/LogsPage';

export function App() {
  return (
    <HashRouter>
      <nav className="topnav">
        <NavLink to="/" end className="brand">🧠 Brain Games</NavLink>
        <span className="spacer" />
        <NavLink to="/" end>Games</NavLink>
        <NavLink to="/logs">Logs</NavLink>
      </nav>
      <div className="container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/game/:id" element={<GamePage />} />
          <Route path="/logs" element={<LogsPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>
    </HashRouter>
  );
}
