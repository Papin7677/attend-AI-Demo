/** Data model of the simulated AttendAI backend. Mirrors what the real API would store. */

export type Look = { skin: string; hair: string; shirt: string; style: 0 | 1 | 2 };

export type StaffRole = 'teacher' | 'admin' | 'dpo' | 'director';
export type Role = StaffRole | 'student' | 'parent';

export type Staff = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  provider: 'microsoft' | 'google';
  active: boolean;
  look: Look;
  /** Locked after a security incident until the person sets up sign-in again. */
  locked?: boolean;
};

export type Student = {
  id: string;
  first: string;
  last: string;
  classId: string;
  birth: string; // YYYY-MM-DD
  email: string;
  parentId?: string;
  look: Look;
  status: 'active' | 'left';
  leftAt?: number;
};

export type Parent = { id: string; name: string; email: string; childIds: string[] };

export type Klass = { id: string; name: string; homeroomId: string };

export type Lesson = {
  id: string;
  classId: string;
  subject: string;
  teacherId: string;
  weekday: 1 | 2 | 3 | 4 | 5;
  start: string; // HH:MM
  end: string;
  room: string;
};

export type Answer = 'pending' | 'yes' | 'no';
export type Lang = 'cs' | 'sk' | 'en';

export type Consent = {
  studentId: string;
  student: Answer;
  parent: Answer | 'not-needed';
  updatedAt: number;
  invitedAt?: number;
  history: { at: number; who: 'student' | 'parent'; answer: Answer }[];
};

export type Template = {
  studentId: string;
  createdAt: number;
  /** Set when consent is withdrawn or the student leaves; the retention job deletes it after this time. */
  deleteAt?: number;
  deleteReason?: string;
  /** Short fingerprint of the encrypted 128-number vector. The vector itself never leaves the server. */
  fingerprint: string;
};

export type MarkMethod = 'face' | 'teacher' | 'late' | 'not-seen' | 'qr';

export type Mark = {
  present: boolean | null;
  method: MarkMethod;
  /** Face-match status as proposed by the server. */
  proposal: 'matched' | 'unsure' | 'optout' | 'notseen';
  confidence?: number;
  edited?: boolean;
  at?: number;
};

export type UnknownFace = { id: string; quality: number; assignedTo?: string; dismissed?: boolean };

export type AttendanceSession = {
  id: string;
  lessonId: string;
  classId: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  status: 'queued' | 'matching' | 'review' | 'confirmed';
  mode: 'photo' | 'video' | 'manual';
  startedAt: number;
  capturedAt?: number;
  photoDeletedAt?: number;
  facesDetected?: number;
  marks: Record<string, Mark>;
  unknownFaces: UnknownFace[];
  confirmedAt?: number;
  durationMs?: number;
  sync: { status: 'none' | 'sending' | 'sent' | 'csv'; at?: number; system?: string };
  editedAfterConfirm?: boolean;
  /** Why the session switched to manual marking, if it did. */
  note?: string;
  /** Why the lesson was marked by hand, so speed and accuracy statistics count real photos only. */
  manualReason?: 'chosen' | 'camera' | 'paused' | 'server' | 'expired' | 'failed';
  /** Class QR check-in, open while the teacher shows the code. */
  qr?: { openedAt: number; closedAt?: number };
  /** The list became ready while the teacher was away (queued or slow matching): show a notice. */
  readyNotice?: boolean;
};

export type Email = {
  id: string;
  to: string;
  subject: string;
  body: string;
  at: number;
  read: boolean;
  action?: { label: string; href: string };
};

export type AuditEntry = { id: string; at: number; actor: string; action: string; category: 'attendance' | 'consent' | 'data' | 'admin' | 'security' | 'licence' };

export type Dsr = {
  id: string;
  studentId: string;
  requester: string;
  type: 'access' | 'export' | 'delete' | 'rectify' | 'object';
  detail: string;
  receivedAt: number;
  dueAt: number;
  status: 'open' | 'done';
  doneAt?: number;
};

export type IncidentStep = { id: string; label: string; doneAt?: number; by?: string };

export type Incident = {
  id: string;
  kind: 'account' | 'templates';
  openedAt: number;
  title: string;
  what: string;
  data: string;
  /** High risk to the people affected: they must be told too (GDPR Art. 34). */
  highRisk: boolean;
  steps: IncidentStep[];
  timeline: { at: number; text: string }[];
  /** Staff account locked by the incident, if any. */
  lockedStaffId?: string;
  /** Class whose students are affected (template case). */
  classId?: string;
  /** Students whose data was affected: they (and their parents) get the Art. 34 notice. */
  affectedIds?: string[];
  warned: { h24?: boolean; h6?: boolean };
  delayReason?: string;
  noticeSentAt?: number;
  status: 'open' | 'notified' | 'closed';
  notifiedAt?: number;
};

export type Deletion = { id: string; at: number; subject: string; what: string; reason: string };

export type VendorMessage = { id: string; from: 'dpo' | 'vendor'; text: string; at: number };

export type Dpia = {
  year: string;
  status: 'draft' | 'approved' | 'changes';
  checks: Record<string, boolean>;
  decidedAt?: number;
  /** DPO can pause face matching at any time; manual attendance keeps working. */
  processingPaused: boolean;
};

export type Plan = 'standard' | 'premium';

export type Licence = {
  plan: Plan;
  current: { year: string; pilot: boolean; signedAt: number };
  renewal?: { year: string; plan: Plan; signedAt?: number };
};

export type Invoice = { id: string; year: string; plan: Plan; students: number; amount: number; issuedAt: number; status: 'issued' | 'paid' | 'waived' };

export type QueuedCapture = {
  id: string;
  sessionId: string;
  at: number;
  /** Why it waits: the phone is offline, or our server did not answer. */
  reason: 'offline' | 'server';
  attempts: number;
  /** Earliest time of the next automatic retry. */
  nextAt: number;
  /** The capture on the device, kept across reloads until it is matched or deleted. */
  fileUri?: string;
};

export type EnrolAttempts = { failed: number; lastAt: number; choice?: 'device' | 'school' | 'skip'; invitedAt?: number };

export type Db = {
  version: number;
  school: { id: string; name: string; sis: string; lastSisSync: number; enrolmentDay?: number };
  staff: Staff[];
  students: Student[];
  parents: Parent[];
  classes: Klass[];
  lessons: Lesson[];
  consents: Record<string, Consent>;
  templates: Record<string, Template>;
  sessions: AttendanceSession[];
  outbox: Email[];
  audit: AuditEntry[];
  dsr: Dsr[];
  incidents: Incident[];
  deletions: Deletion[];
  vendorChat: VendorMessage[];
  dpia: Dpia;
  licence: Licence;
  invoices: Invoice[];
  queue: QueuedCapture[];
  vendorTickets: { id: string; at: number; text: string }[];
  /** Failed selfie tries per student, for the "needs help" list. */
  enrolAttempts: Record<string, EnrolAttempts>;
  /** Per teacher: how often they chose to mark by hand, and whether manual comes first. */
  teacherPrefs: Record<string, { manualPicks: number; manualFirst?: boolean; asked?: boolean }>;
};

export type Demo = {
  online: boolean;
  clockOffset: number;
  /** Simulated recognition server. */
  server: 'normal' | 'slow' | 'down';
  serverDownSince?: number;
  /** Simulated selfie quality checks. */
  selfie: 'random' | 'failFirst' | 'pass' | 'fail';
  /** Without a camera, capture an illustrated sample photo instead of showing the failure path. */
  samplePhoto: boolean;
};

export type Session = { role: Role; userId: string } | null;
