/**
 * Simulated recognition engine. The real service runs YuNet (detection) and SFace (128-number templates)
 * on our own CPUs and compares faces only with the roster of the class being taught.
 * Here we produce a realistic result from the roster, consents and templates.
 */
import { hash, rng } from '@/lib/rng';

import type { AttendanceSession, Db, Mark, UnknownFace } from './types';

export const MATCH_THRESHOLD = 0.8;

export function canMatch(db: Db, studentId: string): boolean {
  const c = db.consents[studentId];
  const t = db.templates[studentId];
  if (!c || !t || t.deleteAt) return false;
  return c.student === 'yes' && (c.parent === 'yes' || c.parent === 'not-needed');
}

export function rosterOf(db: Db, classId: string) {
  return db.students.filter((s) => s.classId === classId && s.status === 'active');
}

/** Who is physically in the room for a given lesson on a given day (deterministic per lesson+date). */
export function presentInRoom(sessionKey: string, studentId: string): boolean {
  const r = rng(hash(`${sessionKey}|${studentId}`))();
  return r > 0.07;
}

export function simulateMatch(
  db: Db,
  session: Pick<AttendanceSession, 'id' | 'classId' | 'lessonId' | 'date'>,
  opts: { forceExamples?: boolean } = {},
): { marks: Record<string, Mark>; unknownFaces: UnknownFace[]; facesDetected: number } {
  const r = rng(hash(`match|${session.lessonId}|${session.date}`));
  const key = `${session.lessonId}|${session.date}`;
  const roster = rosterOf(db, session.classId);
  const marks: Record<string, Mark> = {};
  const unknownFaces: UnknownFace[] = [];
  let faces = 0;

  for (const s of roster) {
    const inRoom = presentInRoom(key, s.id);
    if (inRoom) faces++;
    if (!canMatch(db, s.id)) {
      // Never compared: no consent or no template. The teacher ticks them by hand.
      marks[s.id] = { present: null, method: 'teacher', proposal: 'optout' };
      continue;
    }
    if (!inRoom) {
      marks[s.id] = { present: false, method: 'not-seen', proposal: 'notseen' };
      continue;
    }
    const roll = r();
    if (roll < 0.012) {
      marks[s.id] = { present: null, method: 'face', proposal: 'unsure', confidence: 0.62 + r() * 0.16 };
    } else if (roll < 0.018) {
      // Face turned away or covered: detected but not matched. Shows up as an unknown face to tag.
      marks[s.id] = { present: false, method: 'not-seen', proposal: 'notseen' };
      unknownFaces.push({ id: `f${unknownFaces.length + 1}`, quality: 0.4 + r() * 0.2 });
    } else {
      marks[s.id] = { present: true, method: 'face', proposal: 'matched', confidence: 0.86 + r() * 0.13 };
    }
  }

  if (opts.forceExamples) {
    const matched = Object.entries(marks).filter(([, m]) => m.proposal === 'matched').map(([id]) => id);
    if (!Object.values(marks).some((m) => m.proposal === 'unsure') && matched[3]) {
      marks[matched[3]] = { present: null, method: 'face', proposal: 'unsure', confidence: 0.71 };
    }
    if (!unknownFaces.length && matched[9]) {
      marks[matched[9]] = { present: false, method: 'not-seen', proposal: 'notseen' };
      unknownFaces.push({ id: 'f1', quality: 0.48 });
    }
  }
  return { marks, unknownFaces, facesDetected: faces };
}
