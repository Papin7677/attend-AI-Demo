/**
 * The simulated AttendAI server. Holds the whole database plus demo settings (network, clock offset)
 * and the signed-in session. Persisted with AsyncStorage, so data survives app restarts.
 * Screens never write here directly; they call functions in ./api.ts, like they would a real backend.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { produce } from 'immer';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createSeed, DB_VERSION } from './seed';
import type { Db, Demo, Session } from './types';

type State = {
  db: Db;
  demo: Demo;
  session: Session;
  hydrated: boolean;
};

export const useServer = create<State>()(
  persist(
    (): State => ({
      db: createSeed(Date.now()),
      demo: { online: true, clockOffset: 0 },
      session: null,
      hydrated: false,
    }),
    {
      name: 'attendai-server',
      version: DB_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ db: s.db, demo: s.demo, session: s.session }),
      migrate: () => ({ db: createSeed(Date.now()), demo: { online: true, clockOffset: 0 }, session: null }) as unknown as State,
      onRehydrateStorage: () => () => useServer.setState({ hydrated: true }),
    },
  ),
);

/** Simulated "now": real time plus the demo clock offset (used to fast-forward retention and deadlines). */
export function now(): number {
  return Date.now() + useServer.getState().demo.clockOffset;
}

/** Apply a change to the database (immutable update). */
export function mutate(fn: (db: Db) => void) {
  useServer.setState((s) => ({ db: produce(s.db, fn) }));
}

export function setDemo(patch: Partial<Demo>) {
  useServer.setState((s) => ({ demo: { ...s.demo, ...patch } }));
}

export function resetAll() {
  useServer.setState({ db: createSeed(Date.now()), demo: { online: true, clockOffset: 0 }, session: null });
}

/** The whole database. Derive lists in the component, not in a selector, so references stay stable. */
export const useData = () => useServer((s) => s.db);
export const useDemo = () => useServer((s) => s.demo);
export const useSession = () => useServer((s) => s.session);

/** Re-render every `ms` so time-based labels (countdowns, "now" lesson) stay current. */
export function useNow(ms = 30_000): number {
  const offset = useServer((s) => s.demo.clockOffset);
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setT(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return t + offset;
}

/** The signed-in user's id (screens under a role layout can assume there is one). */
export function useUserId(): string {
  return useServer((s) => s.session?.userId ?? '');
}
