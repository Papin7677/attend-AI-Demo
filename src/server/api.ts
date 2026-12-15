/**
 * Mock API. Every function behaves like a call to the AttendAI backend: async, with latency,
 * failing when the simulated network is offline, writing an audit entry, sending e-mails
 * (to the in-app outbox) and syncing with the simulated school information system.
 * Replace the bodies with real HTTP calls later; screens do not need to change.
 */
import { File } from 'expo-file-system';

import { licenceCost } from '@/lib/pricing';
import { hash, uid } from '@/lib/rng';
import { DAY, HOUR, age, dateTime, ymd } from '@/lib/time';

import { mutate, now, useServer } from './db';
import { canMatch, rosterOf, simulateMatch } from './matching';
import { setProgress } from './progress';
import { inviteEmail } from './seed';
import type { Answer, AttendanceSession, Db, Dsr, Email, Incident, IncidentStep, Lang, Plan, QueuedCapture, Role, StaffRole } from './types';

export class OfflineError extends Error {
  constructor() {
    super('No connection. Try again when you are back online.');
  }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const db = (): Db => useServer.getState().db;

async function call(ms = 350) {
  await wait(ms);
  if (!useServer.getState().demo.online) throw new OfflineError();
}

function actor(): string {
  const s = useServer.getState().session;
  if (!s) return 'System';
  const d = db();
  const staff = d.staff.find((x) => x.id === s.userId);
  if (staff) return `${staff.name} (${staff.role === 'admin' ? 'admin' : staff.role === 'dpo' ? 'DPO' : staff.role})`;
  const st = d.students.find((x) => x.id === s.userId);
  if (st) return `${st.first} ${st.last[0]}. (student)`;
  const p = d.parents.find((x) => x.id === s.userId);
  if (p) return `${p.name} (parent)`;
  return 'System';
}

function audit(d: Db, action: string, category: Db['audit'][number]['category'], who = actor()) {
  d.audit.unshift({ id: uid('a'), at: now(), actor: who, action, category });
}

function mail(d: Db, e: Omit<Email, 'id' | 'at' | 'read'>) {
  d.outbox.unshift({ ...e, id: uid('m'), at: now(), read: false });
}

function deleteLocalFile(uri?: string) {
  if (!uri || !uri.startsWith('file:')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Already gone; nothing to delete.
  }
}

export const nameOf = (d: Db, studentId: string) => {
  const s = d.students.find((x) => x.id === studentId);
  return s ? `${s.first} ${s.last}` : 'Unknown student';
};

/* ───────────────────────── Sign-in ───────────────────────── */

export async function signIn(role: Role, userId: string) {
  await wait(500);
  useServer.setState({ session: { role, userId } });
  if (role !== 'student' && role !== 'parent') mutate((d) => audit(d, 'Signed in with SSO + MFA', 'security'));
}

export function signOut() {
  useServer.setState({ session: null });
}

/* ───────────────────────── Teacher: capture and matching ───────────────────────── */

export function createSession(lessonId: string, mode: AttendanceSession['mode'], manualReason?: AttendanceSession['manualReason']): string {
  const d = db();
  const lesson = d.lessons.find((l) => l.id === lessonId)!;
  const id = uid('ses');
  const t = now();
  mutate((x) => {
    x.sessions.push({
      id,
      lessonId,
      classId: lesson.classId,
      teacherId: lesson.teacherId,
      date: ymd(t),
      status: mode === 'manual' ? 'review' : 'matching',
      mode,
      manualReason: mode === 'manual' ? (manualReason ?? 'chosen') : undefined,
      startedAt: t,
      marks:
        mode === 'manual'
          ? Object.fromEntries(rosterOf(d, lesson.classId).map((s) => [s.id, { present: null, method: 'teacher' as const, proposal: 'optout' as const }]))
          : {},
      unknownFaces: [],
      sync: { status: 'none' },
    });
  });
  return id;
}

export const MATCH_STEPS = [
  'Uploading over HTTPS to AWS Frankfurt',
  'Detecting faces (YuNet, on our own CPUs)',
  'Comparing with this class roster only (SFace)',
  'Deleting the photo from the server',
];

export class ServerDownError extends Error {
  constructor() {
    super("AttendAI isn't responding. It's not your Wi-Fi.");
  }
}

const MINUTE = 60_000;
/** Retry delays after the server did not answer: 1, 2, 4, then every 8 minutes. */
const RETRY_MINUTES = [1, 2, 4, 8];
/** A capture waiting for our server is given up after 10 minutes; the teacher marks by hand. */
export const SERVER_GIVE_UP_MS = 10 * MINUTE;
/** A capture queued offline is deleted unmatched after 24 hours. */
export const QUEUE_EXPIRY_MS = 24 * HOUR;
/** After this long without a result, the teacher is told matching is slow and can leave. */
export const SLOW_NOTICE_MS = 30_000;

/** Sessions whose matching is running in this app right now (not persisted). */
const running = new Set<string>();
let processing = false;

/** Keep the capture's address for later, unless it is too big to store on the device. */
function storableUri(uri?: string) {
  return uri && uri.length < 1_500_000 ? uri : undefined;
}

function enqueue(d: Db, sessionId: string, reason: QueuedCapture['reason'], fileUri?: string) {
  const s = d.sessions.find((x) => x.id === sessionId);
  if (!s) return;
  s.status = 'queued';
  const q = d.queue.find((x) => x.sessionId === sessionId);
  const delay = (attempts: number) => (reason === 'server' ? RETRY_MINUTES[Math.min(attempts - 1, RETRY_MINUTES.length - 1)] * MINUTE : 0);
  if (q) {
    q.reason = reason;
    q.attempts += 1;
    q.nextAt = now() + delay(q.attempts);
  } else {
    d.queue.push({ id: uid('q'), sessionId, at: now(), reason, attempts: 1, nextAt: now() + delay(1), fileUri: storableUri(fileUri) });
  }
}

/**
 * Upload a class photo or video and match it. When offline, or when our server does not answer, the capture is
 * queued on the device (encrypted) and retried later. The local file is deleted as soon as matching finishes.
 */
export async function uploadCapture(sessionId: string, fileUri: string | undefined, onStep: (i: number) => void): Promise<'review' | 'queued'> {
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId)!;
    s.capturedAt = now();
  });
  if (!useServer.getState().demo.online) {
    mutate((d) => enqueue(d, sessionId, 'offline', fileUri));
    return 'queued';
  }
  try {
    await runMatching(sessionId, fileUri, onStep, false);
  } catch (e) {
    if (e instanceof OfflineError || e instanceof ServerDownError) {
      // Keep the capture on the device and retry later.
      const reason = e instanceof OfflineError ? 'offline' : 'server';
      mutate((d) => enqueue(d, sessionId, reason, fileUri));
      return 'queued';
    }
    // Matching not possible (e.g. paused by the DPO): fall back to marking by hand, nothing is lost.
    deleteLocalFile(fileUri);
    fallBackToManual(sessionId, e instanceof Error ? e.message : 'Matching failed', db().dpia.processingPaused ? 'paused' : 'failed');
  }
  return 'review';
}

function fallBackToManual(sessionId: string, reason: string, why: NonNullable<AttendanceSession['manualReason']>, notify = false) {
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId);
    if (!s) return;
    s.mode = 'manual';
    s.manualReason = why;
    s.status = 'review';
    s.note = reason;
    s.readyNotice = notify || undefined;
    for (const st of rosterOf(d, s.classId)) if (!s.marks[st.id]) s.marks[st.id] = { present: null, method: 'teacher', proposal: 'optout' };
    d.queue = d.queue.filter((q) => q.sessionId !== sessionId);
  });
}

async function runMatching(sessionId: string, fileUri: string | undefined, onStepCb: (i: number) => void, fromQueue: boolean) {
  const onStep = (i: number) => {
    setProgress(sessionId, i);
    onStepCb(i);
  };
  const slow = () => useServer.getState().demo.server === 'slow';
  running.add(sessionId);
  try {
    onStep(0);
    await call(slow() ? 3000 : 700);
    if (useServer.getState().demo.server === 'down') throw new ServerDownError();
    onStep(1);
    await wait(slow() ? 21_000 : 700);
    onStep(2);
    await wait(slow() ? 21_000 : 650);
    const d = db();
    const s = d.sessions.find((x) => x.id === sessionId);
    // The teacher marked the class by hand meanwhile: the photo is not needed any more.
    if (!s || s.mode === 'manual' || s.status === 'confirmed') {
      deleteLocalFile(fileUri);
      return;
    }
    if (d.dpia.processingPaused) throw new Error('Face matching is paused by the school DPO. Mark the class by hand.');
    const first = !d.sessions.some((x) => x.teacherId === s.teacherId && x.status === 'confirmed' && x.date === s.date);
    const result = simulateMatch(d, s, { forceExamples: first });
    deleteLocalFile(fileUri);
    onStep(3);
    await wait(450);
    mutate((x) => {
      const ses = x.sessions.find((y) => y.id === sessionId);
      if (!ses) return;
      ses.marks = result.marks;
      ses.unknownFaces = result.unknownFaces;
      ses.facesDetected = result.facesDetected;
      ses.photoDeletedAt = now();
      ses.status = 'review';
      // Tell the teacher when the list became ready while they were away.
      if (fromQueue || now() - (ses.capturedAt ?? ses.startedAt) > SLOW_NOTICE_MS) ses.readyNotice = true;
      x.queue = x.queue.filter((q) => q.sessionId !== sessionId);
    });
    onStep(4);
  } finally {
    running.delete(sessionId);
  }
}

/**
 * Process queued captures. By default only those whose retry time has come; `all` retries every one now
 * (the teacher tapped "Match now", or the network just came back).
 */
export async function processQueue(onProgress?: (done: number, total: number) => void, all = true) {
  if (processing) return 0;
  processing = true;
  let done = 0;
  try {
    const t = now();
    const items = db().queue.filter((q) => all || q.nextAt <= t);
    for (const q of items) {
      if (!useServer.getState().demo.online) break;
      if (!db().queue.some((x) => x.id === q.id)) continue;
      mutate((d) => {
        const s = d.sessions.find((x) => x.id === q.sessionId);
        if (s) s.status = 'matching';
      });
      try {
        await runMatching(q.sessionId, q.fileUri, () => {}, true);
      } catch (e) {
        if (e instanceof OfflineError) {
          mutate((d) => enqueue(d, q.sessionId, 'offline'));
          break;
        }
        if (e instanceof ServerDownError) {
          mutate((d) => enqueue(d, q.sessionId, 'server'));
          continue;
        }
        deleteLocalFile(q.fileUri);
        fallBackToManual(q.sessionId, e instanceof Error ? e.message : 'Matching failed', db().dpia.processingPaused ? 'paused' : 'failed', true);
      }
      onProgress?.(++done, items.length);
    }
  } finally {
    processing = false;
  }
  return done;
}

/** Give up on captures that waited too long: 24 hours offline, or 10 minutes for our server. */
export function expireQueue(): number {
  const t = now();
  const d0 = db();
  let n = 0;
  for (const q of d0.queue) {
    const s = d0.sessions.find((x) => x.id === q.sessionId);
    if (!s) continue;
    const age = t - (s.capturedAt ?? q.at);
    if (q.reason === 'offline' && age > QUEUE_EXPIRY_MS) {
      deleteLocalFile(q.fileUri);
      fallBackToManual(s.id, 'The photo expired before it could be matched (24 hours without a connection). It was deleted. Please mark this lesson by hand.', 'expired', true);
      n++;
    } else if (q.reason === 'server' && age > SERVER_GIVE_UP_MS) {
      deleteLocalFile(q.fileUri);
      fallBackToManual(s.id, "Our server didn't respond in time. The photo was deleted. Please mark this lesson by hand.", 'server', true);
      n++;
    }
  }
  // Matching that stopped with the app (for example a reload mid-way) goes back to the queue.
  for (const s of d0.sessions) {
    if (s.status === 'matching' && !running.has(s.id) && !d0.queue.some((q) => q.sessionId === s.id)) mutate((d) => enqueue(d, s.id, 'server'));
  }
  if (n) mutate((d) => audit(d, `Gave up on ${n} queued capture${n === 1 ? '' : 's'}; photos deleted, lessons switched to marking by hand`, 'attendance', 'System'));
  return n;
}

/** The teacher marks the class by hand while the photo still waits: the photo is deleted unmatched. */
export function markQueuedByHand(sessionId: string) {
  const q = db().queue.find((x) => x.sessionId === sessionId);
  deleteLocalFile(q?.fileUri);
  fallBackToManual(sessionId, 'You marked this lesson by hand. The queued photo was deleted without being matched.', 'chosen');
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId);
    if (s) s.readyNotice = undefined;
  });
}

export function clearReadyNotice(sessionId: string) {
  if (!db().sessions.find((x) => x.id === sessionId)?.readyNotice) return;
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId);
    if (s) s.readyNotice = undefined;
  });
}

export function discardSession(sessionId: string) {
  const q = db().queue.find((x) => x.sessionId === sessionId);
  deleteLocalFile(q?.fileUri);
  mutate((d) => {
    d.sessions = d.sessions.filter((s) => s.id !== sessionId);
    d.queue = d.queue.filter((q2) => q2.sessionId !== sessionId);
  });
}

/* ───────────────────────── Teacher: manual and class QR ───────────────────────── */

/** Count how often a teacher chose to mark by hand; after 3 the app offers to start with manual. */
export function recordManualPick(teacherId: string) {
  mutate((d) => {
    const p = (d.teacherPrefs[teacherId] ??= { manualPicks: 0 });
    p.manualPicks += 1;
  });
}

export function setManualFirst(teacherId: string, on: boolean) {
  mutate((d) => {
    const p = (d.teacherPrefs[teacherId] ??= { manualPicks: 0 });
    p.manualFirst = on;
    p.asked = true;
    if (!on) p.manualPicks = 0;
  });
}

export function openQr(sessionId: string) {
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId)!;
    s.qr = { openedAt: now() };
    audit(d, `Opened class QR check-in for ${d.classes.find((c) => c.id === s.classId)!.name}`, 'attendance');
  });
}

export function closeQr(sessionId: string) {
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId);
    if (s?.qr && !s.qr.closedAt) s.qr.closedAt = now();
  });
}

/** Class QR sessions a student can check in to right now (open, in review, opened within the last hour). */
export function openQrFor(d: Db, classId: string, t: number) {
  return d.sessions.filter((s) => s.classId === classId && s.status === 'review' && s.qr && !s.qr.closedAt && s.qr.openedAt > t - HOUR);
}

export async function checkInQr(sessionId: string, studentId: string) {
  await call(400);
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId)!;
    if (!s.qr || s.qr.closedAt || s.status !== 'review') throw new Error('This class QR code is closed. Ask your teacher.');
    const prev = s.marks[studentId] ?? { present: null, method: 'teacher', proposal: 'optout' };
    s.marks[studentId] = { ...prev, present: true, method: 'qr', at: now() };
    audit(d, `${nameOf(d, studentId)} checked in with the class QR code`, 'attendance', 'System');
  });
}

/* ───────────────────────── Teacher: review ───────────────────────── */

export function setMark(sessionId: string, studentId: string, present: boolean, method?: 'teacher' | 'late') {
  const s = db().sessions.find((x) => x.id === sessionId)!;
  const confirmed = s.status === 'confirmed';
  mutate((d) => {
    const ses = d.sessions.find((x) => x.id === sessionId)!;
    const prev = ses.marks[studentId] ?? { present: null, method: 'teacher', proposal: 'optout' };
    const changed = prev.present !== present;
    ses.marks[studentId] = {
      ...prev,
      present,
      method: method ?? (prev.proposal === 'optout' ? 'teacher' : prev.method === 'not-seen' && present ? 'teacher' : prev.method),
      edited: prev.edited || (changed && prev.proposal !== 'optout' && prev.present !== null),
      at: now(),
    };
    if (confirmed && changed) {
      ses.editedAfterConfirm = true;
      audit(d, `Changed ${nameOf(d, studentId)} to ${present ? (method === 'late' ? 'late' : 'present') : 'absent'} in a confirmed record (${d.classes.find((c) => c.id === ses.classId)?.name}, ${ses.date})`, 'attendance');
    }
  });
  if (confirmed) void resync(sessionId);
}

export function setAllUndecided(sessionId: string, present: boolean) {
  mutate((d) => {
    const ses = d.sessions.find((x) => x.id === sessionId)!;
    for (const [sid, m] of Object.entries(ses.marks)) if (m.present === null) ses.marks[sid] = { ...m, present, method: 'teacher', at: now() };
  });
}

export function assignFace(sessionId: string, faceId: string, studentId: string | null) {
  mutate((d) => {
    const ses = d.sessions.find((x) => x.id === sessionId)!;
    const f = ses.unknownFaces.find((x) => x.id === faceId)!;
    if (f.assignedTo && ses.marks[f.assignedTo]) ses.marks[f.assignedTo] = { ...ses.marks[f.assignedTo], present: false, method: 'not-seen' };
    if (studentId) {
      f.assignedTo = studentId;
      f.dismissed = false;
      const prev = ses.marks[studentId];
      ses.marks[studentId] = { ...prev, present: true, method: 'teacher', edited: prev?.proposal !== 'optout', at: now() };
    } else {
      f.assignedTo = undefined;
      f.dismissed = true;
    }
  });
}

export async function confirmSession(sessionId: string) {
  await call(400);
  const d0 = db();
  const plan = d0.licence.plan;
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId)!;
    s.status = 'confirmed';
    s.confirmedAt = now();
    s.durationMs = s.mode === 'manual' ? now() - s.startedAt : now() - (s.capturedAt ?? s.startedAt);
    s.sync = plan === 'premium' ? { status: 'sending' } : { status: 'none' };
    const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
    const present = Object.values(s.marks).filter((m) => m.present).length;
    audit(d, `Confirmed ${d.classes.find((c) => c.id === s.classId)!.name} ${lesson.subject}: ${present}/${Object.keys(s.marks).length} present`, 'attendance');
  });
  if (plan === 'premium') await resync(sessionId, true);
}

/** Premium: live API sync to the class book. Standard: the teacher exports a CSV. */
export async function resync(sessionId: string, notifyParents = false) {
  const plan = db().licence.plan;
  if (plan !== 'premium') return;
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId)!;
    s.sync = { status: 'sending' };
  });
  await wait(900);
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId)!;
    s.sync = { status: 'sent', at: now(), system: d.school.sis };
    audit(d, `Sent ${d.classes.find((c) => c.id === s.classId)!.name} attendance to ${d.school.sis} (live API)`, 'attendance', 'System');
    if (notifyParents) {
      const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
      for (const [sid, m] of Object.entries(s.marks)) {
        if (m.present) continue;
        const st = d.students.find((x) => x.id === sid)!;
        const parent = d.parents.find((p) => p.id === st.parentId);
        mail(d, {
          to: parent ? parent.email : st.email,
          subject: `Absence: ${st.first} missed ${lesson.subject} today`,
          body: `${st.first} ${st.last} was marked absent in ${lesson.subject} (${d.classes.find((c) => c.id === s.classId)!.name}) on ${dateTime(s.startedAt)}.\n\nIf this is a mistake, contact the class teacher. The record in ${d.school.sis} is the official one.`,
        });
      }
    }
  });
}

export function markCsvExported(sessionId: string) {
  mutate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId)!;
    s.sync = { status: 'csv', at: now(), system: 'CSV' };
    audit(d, `Exported ${d.classes.find((c) => c.id === s.classId)!.name} attendance as CSV for ${d.school.sis}`, 'attendance');
  });
}

export function sessionCsv(d: Db, s: AttendanceSession): string {
  const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
  const cls = d.classes.find((c) => c.id === s.classId)!;
  const rows = ['date,class,subject,start,student,email,status,method'];
  for (const st of rosterOf(d, s.classId)) {
    const m = s.marks[st.id];
    const status = m?.present ? (m.method === 'late' ? 'late' : 'present') : 'absent';
    rows.push([s.date, cls.name, lesson.subject, lesson.start, `${st.last} ${st.first}`, st.email, status, m?.method ?? 'teacher'].join(','));
  }
  return rows.join('\n');
}

/* ───────────────────────── Students and parents ───────────────────────── */

export function markRead(emailId: string) {
  mutate((d) => {
    const e = d.outbox.find((x) => x.id === emailId);
    if (e) e.read = true;
  });
}

export async function answerConsent(studentId: string, who: 'student' | 'parent', answer: Exclude<Answer, 'pending'>, lang: Lang) {
  await call(500);
  mutate((d) => {
    const c = d.consents[studentId];
    const st = d.students.find((s) => s.id === studentId)!;
    const wasComplete = canMatch(d, studentId);
    if (who === 'student') c.student = answer;
    else c.parent = answer;
    c.updatedAt = now();
    c.history.push({ at: now(), who, answer });
    audit(d, `Consent ${answer === 'yes' ? 'given' : 'refused'} by ${who} for ${st.first} ${st.last} (notice in ${lang.toUpperCase()})`, 'consent', who === 'student' ? `${st.first} ${st.last[0]}. (student)` : `Parent of ${st.first} ${st.last[0]}.`);
    const complete = c.student === 'yes' && (c.parent === 'yes' || c.parent === 'not-needed');
    if (answer === 'no' && wasComplete) scheduleTemplateDeletion(d, studentId, 'Consent withdrawn');
    if (complete && !d.templates[studentId]) {
      mail(d, {
        to: st.email,
        subject: 'Next step: enrol your face (about 1 minute)',
        body: `Hi ${st.first},\n\n${st.parentId ? 'You and your parent said yes. ' : 'You said yes. '}Take one guided selfie so AttendAI can recognise you in class photos. The selfie is turned into 128 numbers and deleted right away.`,
        action: { label: 'Enrol my face', href: `/enrol?student=${studentId}` },
      });
    }
    if (answer === 'no') {
      mail(d, {
        to: who === 'student' ? st.email : d.parents.find((p) => p.id === st.parentId)!.email,
        subject: 'Your answer is saved: no face data',
        body: `We saved your answer. ${st.first}'s face will not be used. In every lesson the teacher marks ${st.first} present on the same screen by hand. No effect on grades or treatment.\n\nYou can change your mind any time with the link below.`,
        action: { label: 'Change my answer', href: `/consent?student=${studentId}&as=${who}` },
      });
    }
  });
}

export type QualityChecks = { light: boolean; sharp: boolean; angle: boolean; one: boolean };

/**
 * Quality checks on a selfie (light, blur, angle, one face), run on the phone. The Demo controls choose how the
 * simulation behaves: random (the first try often fails on light, as in real life), fail the first try, always pass,
 * or always fail (to show the way out after 3 tries).
 */
export async function checkSelfie(attempt: number): Promise<QualityChecks> {
  await wait(700);
  const mode = useServer.getState().demo.selfie;
  if (mode === 'pass') return { light: true, sharp: true, angle: true, one: true };
  if (mode === 'failFirst') return { light: attempt > 0, sharp: true, angle: true, one: true };
  if (mode === 'fail') {
    const k = attempt % 4;
    return { light: k !== 0, sharp: k !== 1, angle: k !== 2, one: k !== 3 };
  }
  const r = Math.random();
  if (attempt === 0) return { light: r >= 0.5, sharp: true, angle: r < 0.5 || Math.random() > 0.15, one: true };
  return { light: true, sharp: r > 0.08, angle: true, one: r < 0.08 || Math.random() > 0.05 };
}

/** What to do about each failed check, in one sentence. */
export const SELFIE_FIX: Record<keyof QualityChecks, string> = {
  light: 'Too dark. Face a window or turn on a light.',
  sharp: 'Blurry. Hold the phone still or wipe the lens.',
  angle: 'Look straight at the camera, with your face inside the oval.',
  one: 'Someone else is in the picture. Make sure only you are in the frame.',
};

/** After this many failed tries the student is offered another way to enrol. */
export const SELFIE_TRIES = 3;

export function recordSelfieFail(studentId: string) {
  mutate((d) => {
    const a = (d.enrolAttempts[studentId] ??= { failed: 0, lastAt: now() });
    a.failed += 1;
    a.lastAt = now();
  });
}

/** The student's choice after 3 failed tries. "device" e-mails the enrolment link to the student. */
export function chooseEnrolHelp(studentId: string, choice: 'device' | 'school' | 'skip' | undefined) {
  mutate((d) => {
    const a = (d.enrolAttempts[studentId] ??= { failed: 0, lastAt: now() });
    a.choice = choice;
    if (!choice) return;
    const st = d.students.find((x) => x.id === studentId)!;
    if (choice === 'device') {
      mail(d, {
        to: st.email,
        subject: 'Your enrolment link for another device',
        body: `Hi ${st.first},\n\nOpen this link on another phone or a computer with a camera to take your selfie. Until you enrol, your teacher marks you by hand. Your consent stays valid.`,
        action: { label: 'Enrol my face', href: `/enrol?student=${studentId}` },
      });
    }
    audit(d, `${st.first} ${st.last} could not enrol after ${a.failed} tries and chose: ${choice === 'device' ? 'another device' : choice === 'school' ? 'enrolment day at school' : 'skip for now'}`, 'data', 'System');
  });
}

export function setEnrolmentDay(t: number) {
  mutate((d) => {
    d.school.enrolmentDay = t;
    audit(d, `Set the enrolment day to ${dateTime(t)}`, 'admin');
  });
}

/** Invite a student who could not enrol to the enrolment day. */
export async function inviteToEnrolmentDay(studentId: string) {
  await call(400);
  mutate((d) => {
    const st = d.students.find((x) => x.id === studentId)!;
    const day = d.school.enrolmentDay;
    mail(d, {
      to: st.email,
      subject: 'Enrolment day: we will help you with the selfie',
      body: `Hi ${st.first},\n\n${day ? `Come to the enrolment day on ${dateTime(day)}.` : 'The school will tell you the date of the next enrolment day.'} Someone will help you take the selfie in a minute. Until then your teacher marks you by hand.`,
    });
    const a = d.enrolAttempts[studentId];
    if (a) a.invitedAt = now();
    audit(d, `Invited ${st.first} ${st.last} to the enrolment day`, 'admin');
  });
}

export const ENROL_STEPS = ['Turning the selfie into 128 numbers', "Encrypting with the school's key (KMS)", 'Deleting the selfie'];

export async function enrolFace(studentId: string, selfieUri: string | undefined, onStep: (i: number) => void) {
  onStep(0);
  await call(800);
  onStep(1);
  await wait(600);
  deleteLocalFile(selfieUri);
  onStep(2);
  await wait(500);
  mutate((d) => {
    const st = d.students.find((s) => s.id === studentId)!;
    d.templates[studentId] = { studentId, createdAt: now(), fingerprint: hash(studentId + now()).toString(16).slice(0, 8) };
    audit(d, `Enrolled ${st.first} ${st.last}: template encrypted, selfie deleted`, 'data', 'System');
    mail(d, {
      to: st.email,
      subject: 'Receipt: you are enrolled in AttendAI',
      body: `Hi ${st.first},\n\nStored: 128 numbers, encrypted with the school's key. Your selfie was deleted.\nMatched only with your own class roster. Your teacher confirms every list.\n\nWithdraw any time with the link below. Your face data is then deleted within 24 hours.`,
      action: { label: 'Withdraw consent', href: `/privacy?student=${studentId}` },
    });
  });
  onStep(3);
}

function scheduleTemplateDeletion(d: Db, studentId: string, reason: string) {
  const t = d.templates[studentId];
  if (t && !t.deleteAt) {
    t.deleteAt = now() + 24 * HOUR;
    t.deleteReason = reason;
  }
}

export async function withdrawConsent(studentId: string, who: 'student' | 'parent') {
  await call(500);
  mutate((d) => {
    const c = d.consents[studentId];
    const st = d.students.find((s) => s.id === studentId)!;
    if (who === 'student') c.student = 'no';
    else c.parent = 'no';
    c.updatedAt = now();
    c.history.push({ at: now(), who, answer: 'no' });
    scheduleTemplateDeletion(d, studentId, 'Consent withdrawn');
    audit(d, `Consent withdrawn by ${who} for ${st.first} ${st.last}; template deletion scheduled within 24 h`, 'consent', who === 'student' ? `${st.first} ${st.last[0]}. (student)` : `Parent of ${st.first} ${st.last[0]}.`);
    const parent = d.parents.find((p) => p.id === st.parentId);
    mail(d, {
      to: who === 'student' ? st.email : parent!.email,
      subject: 'Withdrawal received',
      body: `We received the withdrawal for ${st.first} ${st.last}. The face template will be deleted within 24 hours and you will get a confirmation e-mail. From the next lesson ${st.first} is marked by the teacher by hand.`,
    });
  });
}

export function exportPersonalData(d: Db, studentId: string): string {
  const st = d.students.find((s) => s.id === studentId)!;
  const t = d.templates[studentId];
  const sessions = d.sessions
    .filter((s) => s.status === 'confirmed' && s.marks[studentId])
    .map((s) => ({ date: s.date, lesson: d.lessons.find((l) => l.id === s.lessonId)?.subject, present: s.marks[studentId].present, method: s.marks[studentId].method }));
  return JSON.stringify(
    {
      controller: d.school.name,
      processor: 'AttendAI',
      exportedAt: new Date(now()).toISOString(),
      student: { name: `${st.first} ${st.last}`, class: d.classes.find((c) => c.id === st.classId)?.name, email: st.email },
      consent: d.consents[studentId],
      faceTemplate: t ? { stored: true, createdAt: new Date(t.createdAt).toISOString(), note: '128 encrypted numbers; not exportable as a face image', scheduledDeletion: t.deleteAt ? new Date(t.deleteAt).toISOString() : null } : { stored: false },
      classPhotosStored: 0,
      attendance: sessions,
    },
    null,
    2,
  );
}

/* ───────────────────────── School admin ───────────────────────── */

export async function syncFromSis() {
  await call(1200);
  let summary = '';
  mutate((d) => {
    const t = now();
    // A new student joins 2.A, and one student in 4.B leaves school.
    const n = d.students.filter((s) => s.classId === '2A').length;
    const id = `s_2A_new${Math.floor(t / 1000) % 100000}`;
    const year = new Date(t).getFullYear();
    const parentId = `p_${id}`;
    d.students.push({ id, first: 'Šimon', last: 'Holub', classId: '2A', birth: `${year - 16}-03-02`, email: `simon.holub${n}@student.sos-lipova.cz`, parentId, look: { skin: '#E4B690', hair: '#2A1C13', shirt: '#6C9A72', style: 0 }, status: 'active' });
    d.parents.push({ id: parentId, name: 'Lenka Holubová', email: 'lenka.holubova@email.cz', childIds: [id] });
    d.consents[id] = { studentId: id, student: 'pending', parent: 'pending', updatedAt: t, history: [] };
    const leaver = d.students.find((s) => s.classId === '4B' && s.status === 'active');
    if (leaver) {
      leaver.status = 'left';
      leaver.leftAt = t;
      const tpl = d.templates[leaver.id];
      if (tpl && !tpl.deleteAt) {
        tpl.deleteAt = t + 30 * DAY;
        tpl.deleteReason = 'Left school (30-day rule)';
      }
    }
    d.school.lastSisSync = t;
    summary = `1 new student in 2.A (Šimon Holub), ${leaver ? `1 leaver in 4.B (${leaver.first} ${leaver.last}, template deleted in 30 days)` : 'no leavers'}`;
    audit(d, `Synced rosters and timetable from ${d.school.sis}: ${summary}`, 'admin');
  });
  return summary;
}

/** Import students from CSV: first,last,birth(YYYY-MM-DD),email */
export async function importCsv(classId: string, text: string) {
  await call(700);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows = lines.filter((l) => !/^first/i.test(l)).map((l) => l.split(/[,;]/).map((x) => x.trim()));
  const valid = rows.filter((r) => r.length >= 4 && /^\d{4}-\d{2}-\d{2}$/.test(r[2]) && r[3].includes('@'));
  mutate((d) => {
    valid.forEach((r, i) => {
      const id = `s_${classId}_imp${now()}${i}`;
      const minor = age(r[2], now()) < 18;
      const parentId = minor ? `p_${id}` : undefined;
      if (parentId) d.parents.push({ id: parentId, name: `Parent of ${r[0]} ${r[1]}`, email: `parent.${r[3]}`, childIds: [id] });
      d.students.push({ id, first: r[0], last: r[1], classId, birth: r[2], email: r[3], parentId, look: { skin: '#E4B690', hair: '#5B3B22', shirt: '#4F7CAC', style: 0 }, status: 'active' });
      d.consents[id] = { studentId: id, student: 'pending', parent: minor ? 'pending' : 'not-needed', updatedAt: now(), history: [] };
    });
    audit(d, `Imported ${valid.length} students into ${d.classes.find((c) => c.id === classId)!.name} from CSV`, 'admin');
  });
  return { added: valid.length, skipped: rows.length - valid.length };
}

export async function sendInvitations(classId: string | 'all') {
  await call(800);
  let count = 0;
  mutate((d) => {
    for (const st of d.students.filter((s) => s.status === 'active' && (classId === 'all' || s.classId === classId))) {
      const c = d.consents[st.id];
      if (c.student === 'pending') {
        d.outbox.unshift(inviteEmail(st, now(), 'student'));
        count++;
      }
      if (c.parent === 'pending' && st.parentId) {
        d.outbox.unshift(inviteEmail(st, now(), 'parent', d.parents.find((p) => p.id === st.parentId)));
        count++;
      }
      c.invitedAt = now();
    }
    audit(d, `Sent ${count} consent invitations (${classId === 'all' ? 'all classes' : d.classes.find((c) => c.id === classId)!.name}) via Amazon SES`, 'consent');
  });
  return count;
}

export async function addStaff(name: string, email: string, role: StaffRole) {
  await call(500);
  mutate((d) => {
    d.staff.push({ id: uid('st'), name, email, role, provider: 'microsoft', active: true, look: { skin: '#E4B690', hair: '#2A1C13', shirt: '#4F7CAC', style: 0 } });
    audit(d, `Added ${name} as ${role}; sign-in with Microsoft SSO and MFA`, 'admin');
  });
}

export function setStaffActive(id: string, active: boolean) {
  mutate((d) => {
    const s = d.staff.find((x) => x.id === id)!;
    s.active = active;
    audit(d, `${active ? 'Re-activated' : 'Deactivated'} ${s.name}`, 'admin');
  });
}

/* ───────────────────────── DPO ───────────────────────── */

export function toggleCheck(id: string) {
  mutate((d) => {
    d.dpia.checks[id] = !d.dpia.checks[id];
  });
}

export async function decideDpia(decision: 'approved' | 'changes' | 'draft') {
  await call(400);
  mutate((d) => {
    d.dpia.status = decision;
    d.dpia.decidedAt = now();
    audit(d, decision === 'approved' ? `Approved the DPIA for ${d.dpia.year}` : decision === 'changes' ? `Requested changes to the DPIA for ${d.dpia.year}; renewal on hold` : 'Reopened the DPIA review', 'licence');
    if (decision !== 'draft') {
      const director = d.staff.find((s) => s.role === 'director')!;
      mail(d, {
        to: director.email,
        subject: decision === 'approved' ? 'DPIA approved: you can sign the licence' : 'DPIA: changes requested',
        body: decision === 'approved' ? `Petra approved the DPIA for ${d.dpia.year}. The licence and DPA can now be signed.` : 'The DPO requested changes from the vendor. The renewal is on hold until they are answered.',
      });
    }
  });
}

export function setProcessingPaused(paused: boolean) {
  mutate((d) => {
    d.dpia.processingPaused = paused;
    audit(d, paused ? 'Paused face matching for the whole school (manual attendance still works)' : 'Resumed face matching', 'security');
  });
}

const VENDOR_ANSWERS: [RegExp, string][] = [
  [/opt|manual|alternative|say no/i, 'Students who say no are listed on the same review screen and ticked by the teacher. It takes the same time and is logged the same way. In the pilot, opt-out marks took on average 1.2 s per student.'],
  [/bias|group|skin|accur|error/i, 'We test every model release on a consented test set and report correct-match and wrong-match rates per age, gender and skin-tone group. A release is blocked if any group gets worse. The current report is in the Monitoring tab; the V–VI gap is being addressed with threshold tuning.'],
  [/where|location|eu|transfer|aws/i, 'All data is in AWS Frankfurt (eu-central-1), backups in Ireland (eu-west-1). AWS is our only sub-processor. There are no transfers outside the EU.'],
  [/retent|delet|how long|keep/i, 'Class photos are deleted right after matching, with a 1-hour storage rule as a safety net. Templates are deleted within 24 h of withdrawal and 30 days after a student leaves. Deletions are re-applied after any backup restore.'],
  [/ai act|annex|conformity|high.?risk/i, 'Matching faces in a class photo is remote biometric identification under Annex III 1(a). We meet the high-risk requirements from the start: risk management, data governance, logs, human oversight (teacher confirms every list), and a conformity assessment before 2 Dec 2027.'],
];

export async function askVendor(text: string) {
  mutate((d) => {
    d.vendorChat.push({ id: uid('vc'), from: 'dpo', text, at: now() });
    audit(d, 'Asked the vendor DPO a question', 'licence');
  });
  await wait(1800);
  const answer = VENDOR_ANSWERS.find(([re]) => re.test(text))?.[1] ?? 'Thank you, we will add this to the DPIA template and send the updated document within one working day.';
  mutate((d) => {
    d.vendorChat.push({ id: uid('vc'), from: 'vendor', text: answer, at: now() });
  });
}

export async function raiseWithVendor(text: string) {
  await call(500);
  mutate((d) => {
    d.vendorTickets.push({ id: uid('t'), at: now(), text });
    audit(d, `Raised with vendor: ${text}`, 'licence');
  });
}

export async function logDsr(studentId: string, type: Dsr['type'], requester: string, detail: string) {
  await call(300);
  mutate((d) => {
    d.dsr.unshift({ id: uid('dsr'), studentId, requester, type, detail, receivedAt: now(), dueAt: now() + 30 * DAY, status: 'open' });
    audit(d, `Logged a ${type} request from ${requester}`, 'data');
  });
}

/** One-click fulfilment of a data subject request. Returns a file to hand over for access/export. */
export async function fulfilDsr(id: string): Promise<{ file?: { name: string; content: string } }> {
  await call(800);
  const d0 = db();
  const r = d0.dsr.find((x) => x.id === id)!;
  let file: { name: string; content: string } | undefined;
  if (r.type === 'access' || r.type === 'export') file = { name: `attendai-${r.studentId}.json`, content: exportPersonalData(d0, r.studentId) };
  mutate((d) => {
    const req = d.dsr.find((x) => x.id === id)!;
    const st = d.students.find((s) => s.id === req.studentId)!;
    if (req.type === 'delete' || req.type === 'object') {
      const c = d.consents[st.id];
      c.student = 'no';
      c.updatedAt = now();
      if (d.templates[st.id]) {
        delete d.templates[st.id];
        d.deletions.unshift({ id: uid('del'), at: now(), subject: `${st.first} ${st.last[0]}., ${d.classes.find((c2) => c2.id === st.classId)!.name}`, what: 'Face template', reason: `Data subject request (${req.type})` });
      }
    }
    req.status = 'done';
    req.doneAt = now();
    audit(d, `Fulfilled ${req.type} request for ${st.first} ${st.last}`, 'data');
    mail(d, { to: st.email, subject: `Your ${req.type} request is done`, body: `Your request (${req.detail}) was handled on ${dateTime(now())}.` });
  });
  return { file };
}

const step = (id: string, label: string, done?: { at: number; by: string }): IncidentStep => ({ id, label, doneAt: done?.at, by: done?.by });

/**
 * Open a simulated security incident. "account": a teacher account was misused (attendance lists only).
 * "templates": encrypted face templates of one class may have been copied (biometric data, high risk).
 */
export async function startIncident(kind: Incident['kind'] = 'account') {
  await wait(300);
  mutate((d) => {
    const t = now();
    const sys = { at: t, by: 'AttendAI, automatically' };
    const teacher = d.staff.find((s) => s.role === 'teacher' && s.name.startsWith('Marcus')) ?? d.staff.find((s) => s.role === 'teacher')!;
    const cls = d.classes.find((c) => c.id === '3B') ?? d.classes[0];
    const inClass = d.students.filter((s) => s.classId === cls.id && s.status === 'active');
    const affectedIds = inClass.filter((s) => d.templates[s.id]).map((s) => s.id);
    const withTpl = affectedIds.length;
    const inc: Incident =
      kind === 'account'
        ? {
            id: uid('inc'),
            kind,
            openedAt: t,
            title: 'Teacher account misused',
            what: `${teacher.name}'s account signed in from an unknown device and viewed 3 class lists. MFA blocked a second attempt.`,
            data: 'Attendance records of 3.A, 3.B and 4.B (79 students). No face templates and no photos: templates are encrypted with the school key and were not accessed.',
            highRisk: false,
            lockedStaffId: teacher.id,
            steps: [
              step('revoke', 'Sessions revoked', sys),
              step('reset', 'Password reset forced', sys),
              step('lock', `${teacher.name.split(' ')[0]}'s account locked`, sys),
              step('review', 'Security alert reviewed'),
              step('resetup', `${teacher.name.split(' ')[0]} set up sign-in again`),
            ],
            timeline: [{ at: t, text: 'Unknown-device sign-in detected; sessions revoked, password reset forced, account locked' }],
            warned: {},
            status: 'open',
          }
        : {
            id: uid('inc'),
            kind,
            openedAt: t,
            title: 'Face templates possibly exposed',
            what: `A misconfigured backup copy of the ${cls.name} template store was readable for 40 minutes. Access logs show one unknown download.`,
            data: `Encrypted face templates of ${withTpl} students in ${cls.name} (biometric data). The templates are encrypted with the school's own key, which was not exposed. No photos are stored.`,
            highRisk: true,
            classId: cls.id,
            affectedIds,
            steps: [
              step('close', 'Backup copy made private', sys),
              step('rotate', "School's encryption key rotated", sys),
              step('logs', 'Template access logs reviewed'),
              step('pause', 'Face matching paused for the school'),
              step('notice', 'Students and parents told (Art. 34)'),
            ],
            timeline: [{ at: t, text: 'Readable backup copy detected; made private and encryption key rotated' }],
            warned: {},
            status: 'open',
          };
    d.incidents.unshift(inc);
    if (inc.lockedStaffId) {
      const st = d.staff.find((s) => s.id === inc.lockedStaffId);
      if (st) st.locked = true;
    }
    const dpo = d.staff.find((s) => s.role === 'dpo')!;
    const dir = d.staff.find((s) => s.role === 'director')!;
    for (const to of [dpo.email, dir.email]) mail(d, { to, subject: `Security incident: ${inc.title.toLowerCase()}`, body: 'AttendAI detected a possible personal data breach. The facts, the steps taken and a pre-filled breach report are in the DPO console. The school must notify ÚOOÚ within 72 hours.' });
    audit(d, `Security incident opened: ${inc.title} (GDPR Art. 33 clock started)`, 'security', 'System');
  });
}

function incidentLog(d: Db, id: string, text: string) {
  const i = d.incidents.find((x) => x.id === id);
  if (i) i.timeline.push({ at: now(), text });
}

function doneStep(d: Db, i: Incident, stepId: string, by: string) {
  const st = i.steps.find((x) => x.id === stepId);
  if (!st || st.doneAt) return;
  st.doneAt = now();
  st.by = by;
  i.timeline.push({ at: now(), text: `${st.label} · ${by}` });
}

export function completeIncidentStep(id: string, stepId: string) {
  mutate((d) => {
    const i = d.incidents.find((x) => x.id === id)!;
    doneStep(d, i, stepId, actor());
    audit(d, `Incident step done: ${i.steps.find((x) => x.id === stepId)?.label}`, 'security');
  });
}

/** Pause face matching from the incident screen; completes the incident step. */
export function pauseForIncident(id: string) {
  setProcessingPaused(true);
  mutate((d) => {
    const i = d.incidents.find((x) => x.id === id)!;
    doneStep(d, i, 'pause', actor());
  });
}

/** Short notice to the students and parents affected (GDPR Art. 34), in their language. */
export function incidentNotice(i: Incident, d: Db, lang: Lang): { subject: string; body: string } {
  const cls = d.classes.find((c) => c.id === i.classId)?.name ?? '';
  if (lang === 'cs')
    return {
      subject: 'Důležité: možný únik šablon obličeje',
      body: `Dobrý den,\n\nzáloha šifrovaných šablon obličeje třídy ${cls} byla 40 minut přístupná. Šablony jsou šifrované klíčem školy, který unikl nebyl, a nejsou z nich vidět fotografie. Klíč jsme vyměnili a rozpoznávání obličejů je pozastaveno.\n\nNemusíte nic dělat. Souhlas můžete kdykoli odvolat; šablona se pak smaže do 24 hodin.\n\nKontakt: pověřenec pro ochranu osobních údajů školy.`,
    };
  if (lang === 'sk')
    return {
      subject: 'Dôležité: možný únik šablón tváre',
      body: `Dobrý deň,\n\nzáloha šifrovaných šablón tváre triedy ${cls} bola 40 minút prístupná. Šablóny sú šifrované kľúčom školy, ktorý neunikol, a nie sú z nich vidieť fotografie. Kľúč sme vymenili a rozpoznávanie tvárí je pozastavené.\n\nNemusíte nič robiť. Súhlas môžete kedykoľvek odvolať; šablóna sa potom zmaže do 24 hodín.\n\nKontakt: zodpovedná osoba školy.`,
    };
  return {
    subject: 'Important: face templates may have been exposed',
    body: `Hello,\n\nA backup copy of the encrypted face templates of class ${cls} was readable for 40 minutes. The templates are encrypted with the school's key, which was not exposed, and no photos can be made from them. We changed the key and paused face matching.\n\nYou don't need to do anything. You can withdraw consent at any time; the template is then deleted within 24 hours.\n\nContact: the school's data protection officer.`,
  };
}

export async function sendIncidentNotice(id: string, lang: Lang) {
  await call(600);
  mutate((d) => {
    const i = d.incidents.find((x) => x.id === id)!;
    const n = incidentNotice(i, d, lang);
    let count = 0;
    for (const st of d.students.filter((s) => (i.affectedIds ?? []).includes(s.id))) {
      mail(d, { to: st.email, ...n });
      count++;
      const parent = d.parents.find((p) => p.id === st.parentId);
      if (parent) {
        mail(d, { to: parent.email, ...n });
        count++;
      }
    }
    i.noticeSentAt = now();
    doneStep(d, i, 'notice', actor());
    incidentLog(d, id, `Notice sent to ${count} students and parents (${lang.toUpperCase()})`);
    audit(d, `Sent an incident notice to ${count} students and parents (GDPR Art. 34)`, 'security');
  });
}

export function setDelayReason(id: string, reason: string) {
  mutate((d) => {
    const i = d.incidents.find((x) => x.id === id)!;
    i.delayReason = reason;
  });
}

export function setIncidentStatus(id: string, status: 'notified' | 'closed') {
  mutate((d) => {
    const i = d.incidents.find((x) => x.id === id)!;
    i.status = status;
    if (status === 'notified') i.notifiedAt = now();
    incidentLog(d, id, status === 'notified' ? 'ÚOOÚ notified' : 'Incident closed');
    audit(d, status === 'notified' ? 'Notified ÚOOÚ about the incident' : 'Closed the incident', 'security');
  });
}

/** A locked staff member sets up sign-in again (new password and MFA through the school account). */
export async function setUpSignInAgain(staffId: string) {
  await call(800);
  mutate((d) => {
    const st = d.staff.find((s) => s.id === staffId)!;
    st.locked = false;
    for (const i of d.incidents.filter((x) => x.lockedStaffId === staffId)) doneStep(d, i, 'resetup', st.name);
    audit(d, `${st.name} set up sign-in again after the account was locked`, 'security', st.name);
  });
}

/** E-mail the DPO and the director when 24 hours and 6 hours are left to notify the authority. */
export function incidentWarnings(): number {
  const t = now();
  let sent = 0;
  const due = db().incidents.filter((i) => i.status === 'open' && ((!i.warned.h24 && i.openedAt + 48 * HOUR <= t) || (!i.warned.h6 && i.openedAt + 66 * HOUR <= t)));
  if (!due.length) return 0;
  mutate((d) => {
    const dpo = d.staff.find((s) => s.role === 'dpo')!;
    const dir = d.staff.find((s) => s.role === 'director')!;
    for (const i0 of due) {
      const i = d.incidents.find((x) => x.id === i0.id)!;
      const left = i.openedAt + 72 * HOUR - t;
      const which = left <= 6 * HOUR ? 'h6' : 'h24';
      if (i.warned[which]) continue;
      i.warned[which] = true;
      if (which === 'h6') i.warned.h24 = true;
      const label = which === 'h6' ? '6 hours' : '24 hours';
      for (const to of [dpo.email, dir.email]) mail(d, { to, subject: `Incident: ${left > 0 ? `less than ${label} left` : 'the 72 hours have passed'} to notify ÚOOÚ`, body: `"${i.title}" is still open. ${left > 0 ? `Less than ${label} are left to notify the authority.` : 'The deadline has passed. Notify ÚOOÚ now and give the reason for the delay in the report.'}` });
      i.timeline.push({ at: t, text: left > 0 ? `Deadline warning sent: less than ${label} left` : 'Deadline warning sent: the 72 hours have passed' });
      sent++;
    }
  });
  return sent;
}

export function auditCsv(d: Db): string {
  return ['time,actor,category,action', ...d.audit.map((a) => [new Date(a.at).toISOString(), a.actor, a.category, `"${a.action.replace(/"/g, "'")}"`].join(','))].join('\n');
}

export function logView(what: string) {
  mutate((d) => audit(d, `Opened ${what}`, 'security'));
}

export function logExport(what: string) {
  mutate((d) => audit(d, `Exported ${what}`, 'data'));
}

/* ───────────────────────── Director ───────────────────────── */

export function setRenewalPlan(plan: Plan) {
  mutate((d) => {
    if (d.licence.renewal && !d.licence.renewal.signedAt) d.licence.renewal.plan = plan;
  });
}

export async function signRenewal() {
  await call(800);
  mutate((d) => {
    const r = d.licence.renewal!;
    r.signedAt = now();
    d.licence.plan = r.plan;
    const students = d.students.filter((s) => s.status === 'active').length;
    d.invoices.unshift({ id: uid('inv'), year: r.year, plan: r.plan, students, amount: licenceCost(r.plan, students), issuedAt: now(), status: 'issued' });
    audit(d, `Signed the ${r.plan} licence and the DPA for ${r.year}`, 'licence');
    const dpo = d.staff.find((s) => s.role === 'dpo')!;
    mail(d, { to: dpo.email, subject: `Licence and DPA signed for ${r.year}`, body: `The director signed the ${r.plan} licence. The school stays the data controller; AttendAI is the processor under the DPA.` });
  });
}

/* ───────────────────────── Retention job ───────────────────────── */

/** Deletes templates whose deletion time has passed. Runs on app start, when the clock moves, and on demand. */
export function runRetention(): number {
  let deleted = 0;
  const t = now();
  const due = Object.values(db().templates).filter((x) => x.deleteAt && x.deleteAt <= t);
  if (!due.length) return 0;
  mutate((d) => {
    for (const tpl of due) {
      const st = d.students.find((s) => s.id === tpl.studentId);
      delete d.templates[tpl.studentId];
      deleted++;
      d.deletions.unshift({ id: uid('del'), at: t, subject: st ? `${st.first} ${st.last[0]}., ${d.classes.find((c) => c.id === st.classId)?.name}` : 'Former student', what: 'Face template', reason: tpl.deleteReason ?? 'Retention rule' });
      if (st) {
        mail(d, { to: st.email, subject: 'Your face data has been deleted', body: `Hi ${st.first},\n\nYour face template was deleted on ${dateTime(t)}. AttendAI keeps no face data about you now. Your attendance records stay with the school under its own rules.` });
        const parent = d.parents.find((p) => p.id === st.parentId);
        if (parent) mail(d, { to: parent.email, subject: `${st.first}'s face data has been deleted`, body: `The face template was deleted on ${dateTime(t)}.` });
      }
    }
    audit(d, `Retention job deleted ${deleted} template${deleted === 1 ? '' : 's'}`, 'data', 'System');
  });
  return deleted;
}

/** All background jobs of the simulated server: retention, queue expiry and retries, incident deadline warnings. */
export function runJobs(): number {
  const deleted = runRetention();
  expireQueue();
  incidentWarnings();
  if (useServer.getState().demo.online && db().queue.some((q) => q.nextAt <= now())) void processQueue(undefined, false);
  return deleted;
}
