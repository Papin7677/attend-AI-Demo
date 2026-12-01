import { create } from 'zustand';

/** Live matching progress per attendance session (step index in MATCH_STEPS). Not persisted. */
export const useMatchProgress = create<Record<string, number>>(() => ({}));

export function setProgress(sessionId: string, step: number) {
  useMatchProgress.setState({ [sessionId]: step });
}
