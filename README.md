# AttendAI app (demo)

Expo (SDK 58) + Expo Router demo of the AttendAI MVP. There is no backend: all data is dummy data, and every "server" call is a mock that resolves after a short delay.

## Run

```
npm install
npm run web       # browser
npm start         # then scan the QR code with Expo Go
```

## Tabs

- **Teacher (Marcus)**: lesson card → photo or 10-second video → matching → review grid (unsure face, opt-outs) → confirm → synced to Bakaláři. Includes the offline queue and a late arrival.
- **Student (Alex)**: invitation e-mail → one-screen notice → Yes/No → parent consent → guided selfie (fails once on light) → template → withdraw.
- **DPO (Petra)**: overview, trust pack, DPIA checklist, consents, per-group accuracy, data requests, audit log, incident with a 72-hour clock.
- **Director (Sarah)**: licence price calculator, signing (unlocks after the DPIA is approved), 2027 rollout plan.

The tabs share state (`src/store/app-store.ts`): a confirmed lesson appears in the DPO audit log, Alex withdrawing shows up in the teacher review, and the DPIA approval unlocks signing.

## Where things live

| Path | What |
| --- | --- |
| `src/data/dummy.ts` | All dummy data: roster, classes, checklist, documents, accuracy, requests |
| `src/api/mock.ts` | Mock API calls (`matchClassPhoto`, `syncToSis`, `checkSelfie`, `enrolFace`). Replace these with real requests when the backend exists |
| `src/store/app-store.ts` | Shared in-memory state (zustand), resets on reload |
| `src/features/*` | One file per persona flow |
| `src/app/(tabs)/*` | Expo Router tab routes |

No camera is used and no real faces are shown. Students are drawn with SVG.
