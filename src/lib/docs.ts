import { canMatch } from '@/server/matching';
import { consentStats, liveAccuracy } from '@/server/selectors';
import type { Db } from '@/server/types';

import { dateTime } from './time';

export type TrustDoc = { code: string; title: string; meta: string; body: (d: Db, now: number) => string };

/** The trust pack for the DPO. Documents are filled in with the school's own live figures. */
export const TRUST_PACK: TrustDoc[] = [
  {
    code: 'DPIA',
    title: 'Pre-filled DPIA',
    meta: 'GDPR Art. 35 · CZ · SK · EN',
    body: (d, now) => {
      const c = consentStats(d);
      const acc = liveAccuracy(d);
      return `DATA PROTECTION IMPACT ASSESSMENT · ${d.school.name} · school year ${d.dpia.year}
Prepared with AttendAI (processor). Generated ${dateTime(now)}.

1. Processing
Purpose: recording lesson attendance. Means: one classroom photo or a 10-second video per lesson, compared only with the class roster. Legal basis: explicit consent, GDPR Art. 9(2)(a); parents also consent for students under 18.

2. Data
Face templates (128 numbers, encrypted with a KMS key per school) for ${c.enrolled} of ${c.total} students. Class photos: none stored (deleted after matching, 1-hour storage rule). Attendance records: kept under the school's own retention rules.

3. Necessity and proportionality
Non-biometric alternative on the same screen (teacher tick), with no difference in grades or treatment. ${c.optedOut + c.withdrawn} students currently use it. Price does not depend on the consent rate.

4. Risks and measures
- Misidentification: human oversight, the teacher confirms every list. School correct-match rate before review: ${(acc.rate * 100).toFixed(1)} % (target ≥ 98 %).
- Function creep: contract forbids exams, discipline, tracking outside lessons; no emotion or attention analysis (AI Act Art. 5(1)(f)).
- Unauthorised access: SSO + MFA, row-level security per school, separate AWS accounts, yearly external pen test.
- Data loss or breach: incident process with the 72-hour clock; backups in Ireland; deletions re-applied after restore.

5. AI Act
High-risk use under Annex III 1(a). Risk management, data governance, logs, human oversight, accuracy targets and conformity assessment before 2 Dec 2027.

6. Decision (to be completed by the school)
DPO opinion: ____________   Director decision: ____________`;
    },
  },
  {
    code: 'DPA',
    title: 'Data processing agreement',
    meta: 'GDPR Art. 28 · 14 pages',
    body: (d) => `DATA PROCESSING AGREEMENT between ${d.school.name} (controller) and AttendAI (processor).
- Subject: attendance recording from classroom photos for the duration of the licence.
- Instructions: processing only on documented instructions of the school.
- Sub-processors: Amazon Web Services EMEA (eu-central-1 Frankfurt; backups eu-west-1 Ireland). No others; changes notified 30 days ahead.
- Security: TLS in transit, customer-managed KMS keys at rest, MFA, logged access, yearly penetration test.
- Breach: notification to the school without undue delay, with the facts needed for Art. 33.
- Data subject rights: tools in the admin console to access, export and delete.
- End of contract: attendance records returned as CSV, all templates deleted.
- Audit: the school or its auditor may audit once per year.`,
  },
  {
    code: 'ROPA',
    title: 'Records of processing',
    meta: 'GDPR Art. 30',
    body: (d) => `RECORDS OF PROCESSING · ${d.school.name}
Category | Data | Retention | Recipients
Roster | name, class, birth date, school e-mail | while enrolled | teachers of the class
Consent | answers of student and parent, timestamps | 3 years after leaving | DPO, admin
Face template | 128 encrypted numbers | until withdrawal (+24 h) or leaving (+30 days) | nobody (machine use only)
Class photos | image | deleted after matching (max 1 hour) | nobody
Attendance | present/absent, method, who confirmed | school rules (as class book) | teachers, ${d.school.sis}
Audit log | who did what, when | 3 years | DPO
Transfers outside the EU: none.`,
  },
  {
    code: 'FORM',
    title: 'Consent forms and notices',
    meta: 'Student · Parent · CZ · SK · EN',
    body: () => `Consent is collected online from e-mail links, separately from student and parent.
- One-screen notice: "128 numbers, not your photo", only your class, photos deleted, stored in the EU, the teacher has the final word.
- Equal-weight Yes and No buttons. Saying no costs nothing.
- Withdraw link in every e-mail; deletion within 24 hours with a confirmation e-mail.
- Printable versions in Czech, Slovak and English for parents without e-mail.`,
  },
  {
    code: 'AIA',
    title: 'AI Act technical summary',
    meta: 'Annex III 1(a) · v1',
    body: () => `Intended purpose: attendance in a lesson, only within the class roster.
Models: YuNet (detection), SFace (128-d templates), run on AttendAI CPUs. No third-party face API.
Human oversight: every list is confirmed by the teacher before it is saved.
Accuracy targets: ≥ 98 % correct matches before review; < 1 in 1,000 faces matched to the wrong student.
Bias testing: per age, gender and skin-tone group on a separately consented test set; a release is blocked if any group gets worse.
Logs: every match, correction and confirmation is logged.
Prohibited uses excluded: emotion and attention recognition, exams, discipline, tracking outside lessons.`,
  },
  {
    code: 'PEN',
    title: 'Penetration test summary',
    meta: 'External · staging · yearly',
    body: () => `Scope: sign-in, tenant isolation, template theft, photo deletion, API authorisation.
Result: no critical findings; 2 high findings (session timeout, rate limiting) fixed and retested.
Next test: before the start of the next school year.`,
  },
];

export function dpiaEvidence(d: Db): Record<string, string> {
  const c = consentStats(d);
  const manual = d.sessions.filter((s) => s.status === 'confirmed' && Object.values(s.marks).some((m) => m.proposal === 'optout' && m.present !== null)).length;
  const acc = liveAccuracy(d);
  const enrolled = d.students.filter((s) => canMatch(d, s.id)).length;
  return {
    'legal-basis': `Consent records for ${c.total} students; ${enrolled} complete (student${d.students.some((s) => s.parentId) ? ' + parent' : ''}).`,
    'free-consent': `${c.optedOut + c.withdrawn} students marked by hand on the same screen. Price is per student on roster, not per consent.`,
    minors: 'Parents of students under 18 get their own link; both must say yes.',
    minimisation: 'Class photos stored right now: 0. Templates are 128 numbers.',
    'roster-only': 'Matching runs only against the roster of the lesson being taught.',
    retention: `${d.deletions.length} deletions in the log. Withdrawal → 24 h; leaving → 30 days.`,
    'eu-location': 'AWS Frankfurt, backups Ireland. AWS is the only sub-processor.',
    'human-oversight': 'Every list is confirmed by the teacher (Confirm button, audit-logged).',
    'optout-test': `Tested in ${manual} pilot lessons with students marked by hand.`,
    'bias-review': `Vendor per-group report reviewed; school correct-match rate ${(acc.rate * 100).toFixed(1)} %.`,
    'swedish-case': 'Consent freely given with an equal alternative, and this DPIA done before processing.',
    prohibited: 'No emotion or attention analysis, no exams, no discipline, no corridor search.',
  };
}

export const DPIA_CHECKS: { id: string; title: string; ref: string }[] = [
  { id: 'legal-basis', title: 'Legal basis is explicit consent', ref: 'GDPR 9(2)(a)' },
  { id: 'free-consent', title: 'Consent is freely given', ref: 'GDPR 7(4)' },
  { id: 'minors', title: 'Parents consent for minors', ref: 'GDPR 8' },
  { id: 'minimisation', title: 'Data minimisation', ref: 'GDPR 5(1)(c)' },
  { id: 'roster-only', title: 'Matching limited to the class roster', ref: 'GDPR 5(1)(b)' },
  { id: 'retention', title: 'Retention set and enforced', ref: 'GDPR 5(1)(e)' },
  { id: 'eu-location', title: 'Data stays in the EU', ref: 'GDPR 44' },
  { id: 'human-oversight', title: 'Human oversight', ref: 'AI Act 14' },
  { id: 'optout-test', title: 'Opt-out path tested with real classes', ref: 'DPIA test' },
  { id: 'bias-review', title: 'Per-group error rates reviewed', ref: 'AI Act 10 · 15' },
  { id: 'swedish-case', title: 'Answers the 2019 Swedish school case', ref: 'IMY 2019' },
  { id: 'prohibited', title: 'Prohibited uses excluded', ref: 'AI Act 5(1)(f)' },
];
