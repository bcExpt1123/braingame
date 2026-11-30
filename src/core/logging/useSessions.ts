import { useSyncExternalStore } from 'react';
import { getSession, getSessions, subscribe } from './logStore';
import type { SessionLog } from './types';

export function useSessions(): SessionLog[] {
  return useSyncExternalStore(subscribe, getSessions);
}

export function useSession(id: string | null): SessionLog | undefined {
  return useSyncExternalStore(subscribe, () => getSession(id));
}
