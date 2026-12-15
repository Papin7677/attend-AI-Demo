import { router } from 'expo-router';

import type { TodayLesson } from '@/server/selectors';
import type { AttendanceSession, Mark } from '@/server/types';

export function sessionChip(s?: AttendanceSession): { label: string; tone: 'ok' | 'warn' | 'acc' | 'off' } {
  if (!s) return { label: 'Not taken', tone: 'off' };
  if (s.status === 'confirmed') {
    const present = Object.values(s.marks).filter((m) => m.present).length;
    return { label: `${present}/${Object.keys(s.marks).length} present`, tone: 'ok' };
  }
  if (s.status === 'queued') return { label: 'Waiting to match', tone: 'warn' };
  if (s.status === 'matching') return { label: 'Matching…', tone: 'acc' };
  return { label: 'Review open', tone: 'warn' };
}

export function openLesson(item: TodayLesson) {
  if (item.session) router.push(`/teacher/session/${item.session.id}`);
  else router.push(`/teacher/capture?lesson=${item.lesson.id}`);
}

export function methodLabel(m?: Mark): string {
  if (!m) return 'Not marked';
  if (m.present === false) return m.proposal === 'notseen' && !m.edited ? 'Absent · not in photo' : 'Absent';
  if (m.present === null) return 'Not decided';
  switch (m.method) {
    case 'face':
      return `Present · face ${m.confidence ? Math.round(m.confidence * 100) + ' %' : ''}`.trim();
    case 'late':
      return 'Late';
    case 'qr':
      return 'Present · class QR';
    default:
      return 'Present · marked by teacher';
  }
}
