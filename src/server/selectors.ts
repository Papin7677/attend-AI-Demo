/** Read-side queries over the simulated database (what the real API's GET endpoints would return). */
import { DAY, at, weekday, ymd } from '@/lib/time';

import { canMatch, rosterOf } from './matching';
import type { AttendanceSession, Db, Lesson } from './types';

export type TodayLesson = { lesson: Lesson; startsAt: number; endsAt: number; session?: AttendanceSession };

/** The teacher's lessons for the simulated day. On weekends it shows Monday's timetable so the app stays usable. */
export function lessonsForDay(d: Db, teacherId: string, t: number): { day: number; weekendFallback: boolean; items: TodayLesson[] } {
  let w = weekday(t);
  const weekend = w > 5;
  if (weekend) w = 1;
  const date = ymd(t);
  const items = d.lessons
    .filter((l) => l.teacherId === teacherId && l.weekday === w)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((lesson) => ({
      lesson,
      startsAt: at(t, lesson.start),
      endsAt: at(t, lesson.end),
      session: latestSession(d, lesson.id, date),
    }));
  return { day: w, weekendFallback: weekend, items };
}

export function latestSession(d: Db, lessonId: string, date: string) {
  const list = d.sessions.filter((s) => s.lessonId === lessonId && s.date === date);
  return list.find((s) => s.status === 'confirmed') ?? list[list.length - 1];
}

/** In progress (from 10 min before start), else the next one today, else the last one. */
export function currentLesson(items: TodayLesson[], t: number) {
  return (
    items.find((x) => t >= x.startsAt - 10 * 60000 && t <= x.endsAt) ??
    items.find((x) => x.startsAt > t) ??
    items[items.length - 1]
  );
}

export function consentStats(d: Db, classId?: string) {
  const roster = d.students.filter((s) => s.status === 'active' && (!classId || s.classId === classId));
  let enrolled = 0, optedOut = 0, pending = 0, withdrawn = 0, awaitingEnrol = 0;
  for (const s of roster) {
    const c = d.consents[s.id];
    const withdrew = c.history.some((h) => h.answer === 'yes') && (c.student === 'no' || c.parent === 'no');
    if (canMatch(d, s.id)) enrolled++;
    else if (withdrew) withdrawn++;
    else if (c.student === 'no' || c.parent === 'no') optedOut++;
    else if (c.student === 'yes' && (c.parent === 'yes' || c.parent === 'not-needed')) awaitingEnrol++;
    else pending++;
  }
  return { total: roster.length, enrolled, optedOut, pending, withdrawn, awaitingEnrol };
}

export function studentAbsence(d: Db, studentId: string) {
  const list = d.sessions.filter((s) => s.status === 'confirmed' && s.marks[studentId]);
  const absent = list.filter((s) => !s.marks[studentId].present).length;
  return { lessons: list.length, absent, rate: list.length ? absent / list.length : 0 };
}

export const ABSENCE_ALERT = 0.15;

export function absenceAlerts(d: Db, classIds?: string[]) {
  return d.students
    .filter((s) => s.status === 'active' && (!classIds || classIds.includes(s.classId)))
    .map((s) => ({ student: s, ...studentAbsence(d, s.id) }))
    .filter((x) => x.lessons >= 4 && x.rate >= ABSENCE_ALERT)
    .sort((a, b) => b.rate - a.rate);
}

export function classAttendance(d: Db, classId: string) {
  const list = d.sessions.filter((s) => s.status === 'confirmed' && s.classId === classId);
  let present = 0, total = 0;
  for (const s of list) for (const m of Object.values(s.marks)) {
    total++;
    if (m.present) present++;
  }
  return { sessions: list.length, rate: total ? present / total : 0 };
}

/** Correct matches before teacher review, from this school's confirmed lessons. */
export function liveAccuracy(d: Db, since = 0) {
  let auto = 0, correct = 0, corrections = 0, unsure = 0;
  for (const s of d.sessions.filter((x) => x.status === 'confirmed' && x.confirmedAt! >= since)) {
    for (const m of Object.values(s.marks)) {
      if (m.proposal === 'matched') {
        auto++;
        if (m.present && !m.edited) correct++;
        else corrections++;
      }
      if (m.proposal === 'unsure') unsure++;
    }
    corrections += s.unknownFaces.filter((f) => f.assignedTo).length;
  }
  const consentedPresent = correct + corrections + unsure;
  return { auto, correct, corrections, unsure, rate: consentedPresent ? correct / consentedPresent : 0 };
}

/** Vendor's per-group evaluation on the consented test set (published with each model release). */
export const GROUP_REPORT: { group: string; rows: { label: string; correct: number; wrongPer1000: number }[] }[] = [
  { group: 'Age', rows: [{ label: '15–17', correct: 98.7, wrongPer1000: 0.5 }, { label: '18–19', correct: 99.1, wrongPer1000: 0.3 }, { label: '20 and over', correct: 99.0, wrongPer1000: 0.3 }] },
  { group: 'Gender', rows: [{ label: 'Female', correct: 98.8, wrongPer1000: 0.4 }, { label: 'Male', correct: 99.0, wrongPer1000: 0.4 }] },
  { group: 'Skin tone (Fitzpatrick)', rows: [{ label: 'I–II', correct: 99.2, wrongPer1000: 0.3 }, { label: 'III–IV', correct: 98.9, wrongPer1000: 0.4 }, { label: 'V–VI', correct: 97.8, wrongPer1000: 0.9 }] },
];

/** Success metrics from the deck: time saved, recognition accuracy, teacher adoption, enrolment. */
export function successMetrics(d: Db, t: number) {
  const month = d.sessions.filter((s) => s.status === 'confirmed' && s.confirmedAt! >= t - 30 * DAY);
  const faceSessions = month.filter((s) => s.mode !== 'manual' && s.durationMs);
  const avgSeconds = faceSessions.length ? faceSessions.reduce((a, s) => a + s.durationMs!, 0) / faceSessions.length / 1000 : 0;
  const teachers = d.staff.filter((s) => s.role === 'teacher' && s.active);
  const activeTeachers = new Set(month.map((s) => s.teacherId)).size;
  const c = consentStats(d);
  const consented = c.enrolled + c.awaitingEnrol;
  const daily: { date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const day = ymd(t - i * DAY);
    daily.push({ date: day, count: d.sessions.filter((s) => s.status === 'confirmed' && s.date === day).length });
  }
  return {
    lessonsThisMonth: month.length,
    avgSeconds,
    accuracy: liveAccuracy(d, t - 30 * DAY).rate,
    activeTeachers,
    teachers: teachers.length,
    enrolmentCompletion: consented ? c.enrolled / consented : 0,
    consentRate: c.total ? (c.enrolled + c.awaitingEnrol) / c.total : 0,
    minutesSaved: Math.round((month.length * 90 - faceSessions.reduce((a, s) => a + s.durationMs! / 1000, 0)) / 60),
    daily,
  };
}

export function rosterWithMarks(d: Db, s: AttendanceSession) {
  return rosterOf(d, s.classId).map((st) => ({ student: st, mark: s.marks[st.id] }));
}

/** Absence summary for the half-year MŠMT report (secondary schools report twice a year). */
export function absenceReport(d: Db) {
  return d.classes.map((c) => {
    const roster = rosterOf(d, c.id);
    const list = d.sessions.filter((s) => s.status === 'confirmed' && s.classId === c.id);
    let absences = 0, total = 0;
    for (const s of list) for (const m of Object.values(s.marks)) {
      total++;
      if (!m.present) absences++;
    }
    return { cls: c, students: roster.length, lessons: list.length, absences, rate: total ? absences / total : 0 };
  });
}
