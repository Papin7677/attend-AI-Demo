# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The demo is built with Expo (React Native) and also runs as an Android debug build, but it is mostly shown in a laptop browser (`npm run web`, localhost:8081), for example during a pitch. Design for a laptop viewport first; the same screens must still work on a phone.

## Users

Primary audience of this demo: **investors and pitch audiences** watching someone walk through the product, usually on a laptop screen. It has to read as a credible, finished product at a glance and be memorable.

The product's own users, shown in the demo as six roles that the presenter signs in as:

- **Teacher** (Marcus): takes attendance at the start of every lesson from one class photo or a 10-second video, reviews matches, confirms, syncs to the class book.
- **Student** (Alex, Ondřej, Klára, …) and **Parent** (Jana): no account and no app; they act through e-mail links: consent notice, yes/no, selfie enrolment, own attendance, withdraw, data requests.
- **School admin / IT** (Jana D.): rosters and timetable from the school information system, CSV import, consent invitations, enrolment progress, staff.
- **Data protection officer** (Petra): pause face matching, trust pack (DPIA, DPA, records of processing), DPIA checklist (GDPR + AI Act), vendor chat, deletion log, accuracy per group, data subject requests, audit log, incidents with a 72-hour clock.
- **Director** (Sarah): success metrics, licence and price, signing after DPO approval, invoices, absence reports for MŠMT.

## Product Purpose

AttendAI takes attendance from one classroom photo for Czech and Slovak secondary schools and universities. Success for the school: attendance in seconds instead of a ~1.5-minute roll-call per lesson, with the teacher confirming every list. Success for this demo: an investor understands the time saving and believes the product is trustworthy enough for schools to adopt.

## Positioning

**Speed first:** one photo replaces roll-call, photo to confirmed list in under 10 seconds, about 490 CZK of teacher time saved per student per year.
**Privacy is the reason to trust it:** class photos are deleted within minutes, only 128 numbers per enrolled student are kept, consent is a free choice that costs the student nothing, matching is only against the student's own class, the teacher always has the final word, and the whole flow is built around Czech/EU school rules (GDPR, AI Act, ÚOOÚ, Bakaláři, MŠMT).

## Operating Context

- Lesson start in a classroom: teacher on a phone, one photo or a short video pan, review, confirm.
- Students and parents act only from e-mails (an in-app simulated inbox).
- School offices: admin syncs from the school information system (Bakaláři, Škola OnLine, Edookit, IS/STAG, Moodle).
- DPO and director work through compliance documents, deadlines and approvals.
- The demo itself is presented live by one person switching roles, with demo controls to go offline, move the clock forward, run retention, simulate an incident and reset.

## Capabilities and Constraints

- No real backend: a simulated server stores everything on the device, adds network delays, sends e-mails to an in-app inbox and runs background jobs (`src/server/`).
- Face matching is simulated; the camera photo is real but results are generated.
- Pricing shown: Standard 99 CZK / Premium 149 CZK per student per school year; 3 000 000 CZK small-contract limit.
- Consent notice exists in Czech, Slovak and English.
- Expo SDK 58 / React Native; routes in `src/app/` (Expo Router); shared UI in `src/components/ui.tsx`, tokens in `src/theme.ts`.

## Brand Commitments

- Name: **AttendAI**.
- The colour palette is explicitly open: the user rejected the stock green / yellow / red status colours ("generic AI slop") and asked for a new overall colour direction.
- Status labels are shown as a small drawn icon plus plain text, not coloured pills (user decision, 2026-12-01).

## Evidence on Hand

- All people, e-mail addresses and the school (SOŠ Lipová) are fictional; students are drawn as illustrations (`src/components/people.tsx`). Must stay labelled as fictional.
- Metrics in the demo (seconds per lesson, accuracy, minutes saved) come from seeded, simulated data, not real pilots. Do not present them as real customer results, and do not invent customers, testimonials or pilot schools.

## Product Principles

1. Time saved is the headline; every role's first screen should make the saving or the next action obvious.
2. Trust is shown, not claimed: deletions, consents, audit trails and deadlines are visible facts in the UI.
3. Saying no is equal to saying yes: consent UI never nudges.
4. The teacher has the final word: automation proposes, a person confirms.
5. Everything in the demo must be credible to a school DPO, even when the audience is an investor.
