# AttendAI

Attendance from one classroom photo. A working demo of the AttendAI MVP for secondary schools and universities, built with Expo (React Native). It runs in the browser and on Android from the same code.

There is **no real backend**. A simulated server inside the app stores all data on the device, adds network delays, sends e-mails to an in-app inbox and runs background jobs. Face matching is simulated: the app takes a real photo, but the recognition results are generated. All people and the school (SOŠ Lipová) are fictional, and students are drawn as illustrations.

## What you can do

Sign in as any role from the start screen. Staff sign in with a simulated Microsoft/Google SSO + MFA step; students and parents have no account and use links from their e-mails.

| Role | What it covers |
| --- | --- |
| **Teacher** (Marcus) | Today's timetable, take attendance with 1 photo or a 10-second video, offline capture queue, review screen (matched / unsure / not seen / marked by hand), tag unmatched faces, confirm, sync to the class book (Premium) or export CSV (Standard), late arrivals, edits after confirming, records and class absence reports |
| **Student** (Alex, Ondřej, Klára, …) | Inbox with the invitation, consent notice in Czech, Slovak or English, Yes/No, guided selfie enrolment with quality checks, own attendance, withdraw consent, download own data, ask for deletion |
| **Parent** (Jana) | Separate consent for a child under 18, the child's attendance, absence e-mails (Premium), withdraw |
| **School admin** (Jana D.) | Sync rosters and timetable from the school information system, import students from CSV, send consent invitations, enrolment progress, staff and roles |
| **DPO** (Petra) | Pause face matching for the whole school, trust pack (pre-filled DPIA, DPA, records of processing, …), DPIA checklist mapped to GDPR and the AI Act with approve / request changes, chat with the vendor DPO, consents per class, deletion log, accuracy per group, data subject requests with deadlines, audit log, incidents with a 72-hour clock |
| **Director** (Sarah) | Success metrics (time per lesson, accuracy, adoption, enrolment), licence renewal and price (Standard 99 CZK / Premium 149 CZK per student), signing after the DPO approves, invoices, absence report export for MŠMT |

**Demo controls** (on the start screen) let you go offline, move the clock forward (to see 24-hour deletion after withdrawal, deadlines and the incident clock), run the retention job, simulate a security incident and reset all data.

## Requirements

- [Node.js](https://nodejs.org/) 20 or newer (tested with 22)
- For Android only:
  - [Android Studio](https://developer.android.com/studio) with an Android SDK and an emulator (or a phone with USB debugging on)
  - JDK 17 (Android Studio ships one)
  - `ANDROID_HOME` set to your Android SDK folder
  - **Windows:** CMake **3.31.6** from Android Studio → SDK Manager → SDK Tools → CMake (tick "Show package details"). The default CMake 3.22.1 fails on long Windows paths with "Filename longer than 260 characters". The config plugin in `plugins/with-android-cmake.js` picks up 3.31.6 automatically when it is installed.

## Install

```bash
git clone <this repository>
cd attendai-app
npm install
```

## Run in the browser

```bash
npm run web
```

Opens `http://localhost:8081`. If the browser has no camera or you don't allow access, the class photo and the selfie use an illustrated sample instead. Everything else works the same.

## Run on Android

The app uses native modules (camera, storage), so it runs as its own debug build, **not in Expo Go**.

**First time** (and after adding a package with native code): start an emulator or connect a phone, then

```bash
npx expo run:android
```

This generates the `android/` folder, builds the app (5–10 minutes the first time), installs it, starts Metro and opens the app.

**After that**, only Metro needs to run:

```bash
npx expo start
```

Then open AttendAI on the emulator or phone. Don't press `a` in the Metro terminal: that opens Expo Go, not this app.

### If Android shows "Unable to load script"

The app can't reach Metro on port 8081.

1. Make sure Metro is running (`npx expo start`).
2. Forward the port and reload (press R twice in the app):
   ```bash
   adb reverse tcp:8081 tcp:8081
   ```
3. If it still fails, open the dev menu (Ctrl+M on the emulator, shake a phone) → Settings → *Debug server host & port for device* → `localhost:8081`.

## Checks

```bash
npx tsc --noEmit   # typecheck
npx expo lint      # lint
```

## Project structure

```
src/
  app/          Screens (Expo Router). One folder per role: teacher/, student/, parent/, admin/, dpo/, director/
                plus shared screens opened from e-mail links: consent, enrol, privacy, mail/[id], demo
  server/       The simulated backend
    api.ts        Every "API call": capture and matching, consent, enrolment, requests, licence, retention job
    db.ts         The database (zustand + AsyncStorage), simulated clock and network
    seed.ts       Starting data: school, classes, timetable, consents, 6 days of attendance history
    matching.ts   Simulated face matching against the class roster
    selectors.ts  Read-side queries: today's lessons, statistics, metrics, reports
  components/   Shared UI: camera capture, illustrated people, lists, tabs
  lib/          Helpers: dates, pricing, consent notice texts (CZ/SK/EN), trust pack documents, file export
plugins/        Expo config plugin that selects a newer CMake for Windows Android builds
```

To connect a real backend later, replace the function bodies in `src/server/api.ts` with HTTP calls. The screens call only these functions.

## Data and privacy

- All data is stored on the device you run the demo on. Nothing is sent anywhere.
- Every person, e-mail address and the school are invented.
- Photos and selfies taken with the camera are deleted right after the simulated matching, as the product promises.
