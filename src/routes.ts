import { lazyWithPreload } from './core/utils/lazyWithPreload';

// Route-level code splitting. The home page stays in the entry bundle (it is the usual landing page).
export const GamePage = lazyWithPreload(() => import('./pages/GamePage').then((m) => m.GamePage));
export const LogsPage = lazyWithPreload(() => import('./pages/LogsPage').then((m) => m.LogsPage));
