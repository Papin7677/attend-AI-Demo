/**
 * Seed data for the simulated backend. Everything here is invented: a fictional school (SOŠ Lipová),
 * its staff, students and parents. Faces are never stored; students are drawn as illustrations.
 */
import { hash, pick, rng } from '@/lib/rng';
import { DAY, HOUR, at, pastSchoolDays, weekday, ymd } from '@/lib/time';

import { canMatch, simulateMatch } from './matching';
import type { AttendanceSession, Consent, Db, Klass, Lesson, Look, Parent, Staff, Student, Template } from './types';

export const DB_VERSION = 6;

const SKINS = ['#F2D5BB', '#E4B690', '#CC9165', '#A9704A', '#7C4D2E', '#5B3822'];
const HAIRS = ['#2A1C13', '#5B3B22', '#8D5B2C', '#C9A35E', '#161616'];
const SHIRTS = ['#4F7CAC', '#C46B4E', '#6C9A72', '#8E6AA8', '#D3A440', '#4C6B73'];

const MALE = ['Adam', 'Jakub', 'Matěj', 'Tomáš', 'Ondřej', 'Lukáš', 'Filip', 'David', 'Vojtěch', 'Daniel', 'Martin', 'Jan', 'Petr', 'Šimon', 'Marek', 'Dominik', 'Tadeáš', 'Vít'];
const FEMALE = ['Barbora', 'Tereza', 'Eliška', 'Anna', 'Kateřina', 'Natálie', 'Klára', 'Adéla', 'Simona', 'Veronika', 'Lucie', 'Karolína', 'Nikola', 'Michaela', 'Ema', 'Zuzana', 'Julie', 'Sofie'];
const SURNAMES: [string, string][] = [
  ['Novák', 'Nováková'], ['Svoboda', 'Svobodová'], ['Dvořák', 'Dvořáková'], ['Černý', 'Černá'], ['Procházka', 'Procházková'],
  ['Kučera', 'Kučerová'], ['Veselý', 'Veselá'], ['Horák', 'Horáková'], ['Němec', 'Němcová'], ['Marek', 'Marková'],
  ['Pokorný', 'Pokorná'], ['Pospíšil', 'Pospíšilová'], ['Hájek', 'Hájková'], ['Král', 'Králová'], ['Jelínek', 'Jelínková'],
  ['Růžička', 'Růžičková'], ['Beneš', 'Benešová'], ['Fiala', 'Fialová'], ['Sedláček', 'Sedláčková'], ['Doležal', 'Doležalová'],
  ['Zeman', 'Zemanová'], ['Kolář', 'Kolářová'], ['Navrátil', 'Navrátilová'], ['Čermák', 'Čermáková'], ['Urban', 'Urbanová'],
  ['Vaněk', 'Vaňková'], ['Blažek', 'Blažková'], ['Kříž', 'Křížová'], ['Kopecký', 'Kopecká'], ['Holub', 'Holubová'],
];

/** Class 3.B is fixed so the persona Alex Kovář is always there. [first, last, female] */
const CLASS_3B: [string, string, boolean][] = [
  ['Adam', 'Novák', false], ['Barbora', 'Svobodová', true], ['Jakub', 'Dvořák', false], ['Tereza', 'Černá', true],
  ['Matěj', 'Procházka', false], ['Eliška', 'Kučerová', true], ['Tomáš', 'Veselý', false], ['Anna', 'Horáková', true],
  ['Ondřej', 'Němec', false], ['Kateřina', 'Marková', true], ['Lukáš', 'Pokorný', false], ['Natálie', 'Pospíšilová', true],
  ['Filip', 'Hájek', false], ['Klára', 'Králová', true], ['David', 'Jelínek', false], ['Adéla', 'Růžičková', true],
  ['Vojtěch', 'Beneš', false], ['Simona', 'Fialová', true], ['Daniel', 'Sedláček', false], ['Veronika', 'Doležalová', true],
  ['Martin', 'Zeman', false], ['Lucie', 'Kolářová', true], ['Jan', 'Navrátil', false], ['Karolína', 'Čermáková', true],
  ['Petr', 'Urban', false], ['Nikola', 'Vaňková', true], ['Alex', 'Kovář', false], ['Michaela', 'Blažková', true],
];

export const IDS = {
  marcus: 'st_marcus',
  eva: 'st_eva',
  admin: 'st_jana',
  dpo: 'st_petra',
  director: 'st_sarah',
  alex: 's_3B_26',
  alexParent: 'p_3B_26',
  ondrej: 's_3B_8',
  klara: 's_3B_13',
};

function look(r: () => number, female: boolean): Look {
  return { skin: pick(r, SKINS), hair: pick(r, HAIRS), shirt: pick(r, SHIRTS), style: female ? (r() > 0.5 ? 1 : 2) : 0 };
}

function slug(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function createSeed(now: number): Db {
  const r = rng(20270104);
  const year = new Date(now).getFullYear();

  const staff: Staff[] = [
    { id: IDS.marcus, name: 'Marcus Novotný', email: 'm.novotny@sos-lipova.cz', role: 'teacher', provider: 'microsoft', active: true, look: { skin: '#E4B690', hair: '#5B3B22', shirt: '#4C6B73', style: 0 } },
    { id: IDS.eva, name: 'Eva Malá', email: 'e.mala@sos-lipova.cz', role: 'teacher', provider: 'microsoft', active: true, look: { skin: '#F2D5BB', hair: '#C9A35E', shirt: '#6C9A72', style: 2 } },
    { id: IDS.admin, name: 'Jana Dvořáková', email: 'it@sos-lipova.cz', role: 'admin', provider: 'microsoft', active: true, look: { skin: '#E4B690', hair: '#2A1C13', shirt: '#4F7CAC', style: 1 } },
    { id: IDS.dpo, name: 'Petra Šimková', email: 'dpo@sos-lipova.cz', role: 'dpo', provider: 'google', active: true, look: { skin: '#F2D5BB', hair: '#8D5B2C', shirt: '#8E6AA8', style: 1 } },
    { id: IDS.director, name: 'Sarah Bartošová', email: 'reditelka@sos-lipova.cz', role: 'director', provider: 'microsoft', active: true, look: { skin: '#CC9165', hair: '#161616', shirt: '#C46B4E', style: 2 } },
  ];

  const classes: Klass[] = [
    { id: '1A', name: '1.A', homeroomId: IDS.eva },
    { id: '2A', name: '2.A', homeroomId: IDS.marcus },
    { id: '2C', name: '2.C', homeroomId: IDS.eva },
    { id: '3A', name: '3.A', homeroomId: IDS.eva },
    { id: '3B', name: '3.B', homeroomId: IDS.marcus },
    { id: '4B', name: '4.B', homeroomId: IDS.marcus },
  ];
  const ageOf: Record<string, number> = { '1A': 15, '2A': 16, '2C': 16, '3A': 17, '3B': 16, '4B': 18 };
  const sizes: Record<string, number> = { '1A': 30, '2A': 29, '2C': 27, '3A': 26, '3B': 28, '4B': 25 };

  const students: Student[] = [];
  const parents: Parent[] = [];
  for (const c of classes) {
    for (let i = 0; i < sizes[c.id]; i++) {
      let first: string, last: string, female: boolean;
      if (c.id === '3B') [first, last, female] = CLASS_3B[i];
      else {
        female = r() > 0.5;
        first = pick(r, female ? FEMALE : MALE);
        last = pick(r, SURNAMES)[female ? 1 : 0];
      }
      const id = `s_${c.id}_${i}`;
      const by = year - ageOf[c.id] - (r() > 0.6 && ageOf[c.id] !== 18 ? 1 : 0);
      const birth = `${by}-${String(1 + Math.floor(r() * (ageOf[c.id] === 18 ? 9 : 12))).padStart(2, '0')}-${String(1 + Math.floor(r() * 27)).padStart(2, '0')}`;
      const s: Student = {
        id,
        first,
        last,
        classId: c.id,
        birth: id === IDS.alex ? `${year - 16}-09-14` : birth,
        email: `${slug(first)}.${slug(last)}${i}@student.sos-lipova.cz`,
        look: look(r, female),
        status: 'active',
      };
      if (ageOf[c.id] < 18) {
        const pid = `p_${c.id}_${i}`;
        const momLast = SURNAMES.find(([m]) => m === last)?.[1] ?? last;
        const pname = id === IDS.alex ? 'Jana Kovářová' : `${pick(r, FEMALE)} ${momLast}`;
        parents.push({ id: pid, name: pname, email: `${slug(pname).replace(' ', '.')}@email.cz`, childIds: [id] });
        s.parentId = pid;
      }
      students.push(s);
    }
  }

  // Consents and templates
  const consents: Record<string, Consent> = {};
  const templates: Record<string, Template> = {};
  const invitedAt = now - 12 * DAY;
  for (const s of students) {
    const minor = !!s.parentId;
    let student: Consent['student'] = 'yes';
    let parent: Consent['parent'] = minor ? 'yes' : 'not-needed';
    const roll = r();
    if (roll < 0.07) student = 'no';
    else if (roll < 0.1) student = 'pending';
    else if (minor && roll < 0.13) parent = 'pending';
    else if (minor && roll < 0.15) parent = 'no';
    if (s.classId === '3B') {
      student = 'yes';
      parent = 'yes';
      if (s.id === IDS.alex) [student, parent] = ['pending', 'pending'];
      if (s.id === IDS.ondrej) [student, parent] = ['no', 'yes'];
      if (s.id === 's_3B_17') [student, parent] = ['yes', 'no'];
    }
    consents[s.id] = {
      studentId: s.id,
      student,
      parent,
      invitedAt,
      updatedAt: invitedAt + Math.floor(r() * 5 * DAY),
      history: student === 'pending' ? [] : [{ at: invitedAt + DAY, who: 'student', answer: student }],
    };
  }
  for (const s of students) {
    const c = consents[s.id];
    if (c.student === 'yes' && (c.parent === 'yes' || c.parent === 'not-needed')) {
      templates[s.id] = { studentId: s.id, createdAt: c.updatedAt + HOUR, fingerprint: hash(s.id).toString(16).slice(0, 8) };
    }
  }

  // Timetable: Marcus (the persona) and Eva, Monday to Friday.
  const L = (id: string, classId: string, subject: string, teacherId: string, w: Lesson['weekday'], start: string, end: string, room: string): Lesson => ({ id, classId, subject, teacherId, weekday: w, start, end, room });
  const M = IDS.marcus;
  const E = IDS.eva;
  const lessons: Lesson[] = [
    L('l1', '3B', 'Maths', M, 1, '08:00', '08:45', '214'), L('l2', '2A', 'Maths', M, 1, '09:55', '10:40', '214'), L('l3', '4B', 'Physics', M, 1, '11:50', '12:35', 'Lab 2'), L('l4', '1A', 'Maths', M, 1, '13:30', '14:15', '108'),
    L('l5', '1A', 'Maths', M, 2, '08:00', '08:45', '108'), L('l6', '3B', 'Maths', M, 2, '08:55', '09:40', '214'), L('l7', '2C', 'Physics', M, 2, '10:00', '10:45', 'Lab 2'), L('l8', '4B', 'Physics', M, 2, '12:45', '13:30', 'Lab 2'),
    L('l9', '3B', 'Maths', M, 3, '08:00', '08:45', '214'), L('l10', '2A', 'Maths', M, 3, '10:00', '10:45', '214'), L('l11', '3A', 'Physics', M, 3, '11:50', '12:35', 'Lab 2'), L('l12', '4B', 'Maths', M, 3, '13:30', '14:15', '214'),
    L('l13', '4B', 'Physics', M, 4, '08:00', '08:45', 'Lab 2'), L('l14', '3B', 'Maths', M, 4, '09:55', '10:40', '214'), L('l15', '1A', 'Maths', M, 4, '11:50', '12:35', '108'), L('l16', '2A', 'Maths', M, 4, '13:30', '14:15', '214'),
    L('l17', '2C', 'Physics', M, 5, '08:00', '08:45', 'Lab 2'), L('l18', '3B', 'Maths', M, 5, '08:55', '09:40', '214'), L('l19', '3A', 'Physics', M, 5, '10:00', '10:45', 'Lab 2'), L('l20', '2A', 'Maths', M, 5, '11:50', '12:35', '214'),
    L('e1', '2C', 'Czech', E, 1, '08:00', '08:45', '110'), L('e2', '3A', 'English', E, 2, '09:55', '10:40', '110'), L('e3', '1A', 'Czech', E, 3, '08:55', '09:40', '110'),
    L('e4', '3B', 'English', E, 4, '08:00', '08:45', '110'), L('e5', '4B', 'English', E, 5, '09:55', '10:40', '110'),
  ];

  const db: Db = {
    version: DB_VERSION,
    school: { id: 'sos-lipova', name: 'SOŠ Lipová', sis: 'Bakaláři', lastSisSync: now - 3 * HOUR },
    staff,
    students,
    parents,
    classes,
    lessons,
    consents,
    templates,
    sessions: [],
    outbox: [],
    audit: [],
    dsr: [],
    incidents: [],
    deletions: [],
    vendorChat: [
      { id: 'vc0', from: 'vendor', at: now - 20 * DAY, text: 'Hello Petra, this is the AttendAI external DPO. Ask me anything about the DPIA, the DPA or how data is processed. We answer within one working day.' },
    ],
    dpia: {
      year: '2027/28',
      status: 'draft',
      checks: Object.fromEntries(DPIA_CHECK_IDS.map((k) => [k, k !== 'optout-test' && k !== 'bias-review'])),
      processingPaused: false,
    },
    licence: {
      plan: 'standard',
      current: { year: '2026/27', pilot: true, signedAt: now - 60 * DAY },
      renewal: { year: '2027/28', plan: 'standard' },
    },
    invoices: [{ id: 'inv_pilot', year: '2026/27', plan: 'standard', students: students.length, amount: 0, issuedAt: now - 60 * DAY, status: 'waived' }],
    queue: [],
    vendorTickets: [],
    enrolAttempts: {},
    teacherPrefs: {},
  };

  // Attendance history: the last 6 school days, confirmed and synced.
  for (const day of pastSchoolDays(now, 6).reverse()) {
    const w = weekday(day);
    for (const lesson of lessons.filter((l) => l.weekday === w)) {
      const date = ymd(day);
      const start = at(day, lesson.start) + 2 * 60000;
      const base: AttendanceSession = {
        id: `ses_${lesson.id}_${date}`,
        lessonId: lesson.id,
        classId: lesson.classId,
        teacherId: lesson.teacherId,
        date,
        status: 'confirmed',
        mode: r() > 0.85 ? 'video' : 'photo',
        startedAt: start,
        marks: {},
        unknownFaces: [],
        sync: { status: 'sent', at: start + 20000, system: 'Bakaláři' },
      };
      const m = simulateMatch(db, base);
      for (const [sid, mark] of Object.entries(m.marks)) {
        if (mark.proposal === 'unsure') m.marks[sid] = { ...mark, present: true };
        if (mark.proposal === 'optout') m.marks[sid] = { ...mark, present: r() > 0.08, method: 'teacher' };
      }
      m.unknownFaces.forEach((f) => {
        const target = Object.entries(m.marks).find(([sid, mk]) => mk.proposal === 'notseen' && !mk.present && canMatch(db, sid));
        if (target) {
          f.assignedTo = target[0];
          m.marks[target[0]] = { ...target[1], present: true, method: 'teacher', edited: true };
        }
      });
      const dur = 5500 + Math.floor(r() * 7000);
      db.sessions.push({ ...base, marks: m.marks, unknownFaces: m.unknownFaces, facesDetected: m.facesDetected, capturedAt: start + 1500, photoDeletedAt: start + 4000, confirmedAt: start + dur, durationMs: dur });
    }
  }

  // E-mails: invitations for the students who have not answered yet.
  for (const s of students) {
    const c = consents[s.id];
    if (c.student === 'pending') db.outbox.push(inviteEmail(s, invitedAt, 'student'));
    if (c.parent === 'pending' && s.parentId) {
      const p = parents.find((x) => x.id === s.parentId)!;
      db.outbox.push(inviteEmail(s, invitedAt, 'parent', p));
    }
  }
  db.outbox.push({
    id: 'm_news',
    to: students.find((s) => s.id === IDS.alex)!.email,
    subject: 'Class 3.B: trip on Thursday',
    body: 'Bring your ID card and lunch money. Meet at 7:45 at the main entrance.\n\nMarcus Novotný',
    at: now - 2 * DAY,
    read: true,
  });

  // DSR queue, deletion log and audit history.
  const klara = students.find((s) => s.id === IDS.klara)!;
  db.dsr.push(
    { id: 'dsr1', studentId: klara.id, requester: `Parent of ${klara.first} ${klara.last[0]}.`, type: 'access', detail: 'Copy of all data held about Klára', receivedAt: now - 4 * DAY, dueAt: now + 26 * DAY, status: 'open' },
    { id: 'dsr2', studentId: 's_3B_18', requester: 'Daniel S. (student)', type: 'export', detail: 'Attendance records as a file', receivedAt: now - 2 * DAY, dueAt: now + 28 * DAY, status: 'open' },
    { id: 'dsr3', studentId: IDS.ondrej, requester: 'Ondřej N. (student)', type: 'object', detail: 'No biometrics, keep manual attendance', receivedAt: now - 19 * DAY, dueAt: now + 11 * DAY, status: 'done', doneAt: now - 18 * DAY },
  );
  db.deletions.push(
    { id: 'del1', at: now - 9 * DAY, subject: 'Former student, 4.B', what: 'Face template', reason: 'Left school 30 days ago (SIS sync)' },
    { id: 'del2', at: now - 15 * DAY, subject: 'Student, 2.C', what: 'Face template', reason: 'Consent withdrawn (deleted within 24 h)' },
  );
  const audit = [
    [now - 1 * HOUR, 'System', 'Nightly retention job: 0 class photos stored, 0 templates due for deletion', 'data'],
    [now - 3 * HOUR, 'System', 'Synced rosters and timetable from Bakaláři', 'admin'],
    [now - 2 * DAY, 'Petra Šimková (DPO)', 'Exported audit log', 'security'],
    [now - 12 * DAY, 'Jana Dvořáková (admin)', 'Sent consent invitations to 1.A, 2.A, 2.C, 3.A, 3.B, 4.B', 'consent'],
    [now - 60 * DAY, 'Sarah Bartošová (director)', 'Signed the pilot licence and DPA for 2026/27', 'licence'],
  ] as const;
  audit.forEach(([t, actor, action, category], i) => db.audit.push({ id: `a${i}`, at: t, actor, action, category }));
  for (const s of db.sessions.slice(-6)) {
    const lesson = lessons.find((l) => l.id === s.lessonId)!;
    const teacher = staff.find((x) => x.id === s.teacherId)!;
    const present = Object.values(s.marks).filter((m) => m.present).length;
    db.audit.push({ id: `a_${s.id}`, at: s.confirmedAt!, actor: `${teacher.name} (teacher)`, action: `Confirmed ${classes.find((c) => c.id === s.classId)!.name} ${lesson.subject}: ${present}/${Object.keys(s.marks).length} present`, category: 'attendance' });
  }
  db.audit.sort((a, b) => b.at - a.at);
  return db;
}

export function inviteEmail(s: Student, at: number, who: 'student' | 'parent', parent?: Parent) {
  const name = `${s.first} ${s.last}`;
  return {
    id: `m_inv_${who}_${s.id}_${at}`,
    to: who === 'student' ? s.email : parent!.email,
    subject: who === 'student' ? 'Your school uses AttendAI: choose yes or no' : `AttendAI at SOŠ Lipová: your decision for ${s.first}`,
    body:
      who === 'student'
        ? `Hi ${s.first},\n\nYour school can now take attendance from one classroom photo. You decide whether your face is used. If you say no, your teacher marks you present by hand, as today. Nothing else changes.\n\n${s.parentId ? 'Because you are under 18, your parent got their own link and decides too.\n\n' : ''}SOŠ Lipová is the data controller. AttendAI processes data on its behalf.`
        : `Dear ${parent!.name},\n\nSOŠ Lipová would like to take attendance from a classroom photo. Because ${name} is under 18, both you and ${s.first} decide whether ${s.first}'s face is used. Saying no has no effect on grades or treatment.\n\nThe notice explains in one minute what is stored and who sees it.`,
    at,
    read: false,
    action: { label: 'Read the notice and decide', href: `/consent?student=${s.id}&as=${who}` },
  };
}

export const DPIA_CHECK_IDS = [
  'legal-basis', 'free-consent', 'minors', 'minimisation', 'roster-only', 'retention', 'eu-location', 'human-oversight', 'optout-test', 'bias-review', 'swedish-case', 'prohibited',
];
