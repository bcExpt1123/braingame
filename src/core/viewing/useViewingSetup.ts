import { useSyncExternalStore } from 'react';
import { loadViewingSetup, subscribeViewingSetup, type ViewingSetup } from './viewingSetup';

/** The saved viewing setup (or null), kept in step across games and tabs. */
export function useViewingSetup(): ViewingSetup | null {
  return useSyncExternalStore(subscribeViewingSetup, loadViewingSetup, () => null);
}
