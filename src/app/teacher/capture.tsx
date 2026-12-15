import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Capture } from '@/components/camera';
import { Banner, Btn, Card, Row, Screen, Segmented, Txt } from '@/components/ui';
import { createSession, openQr, recordManualPick, setManualFirst, uploadCapture } from '@/server/api';
import { useData, useDemo, useUserId } from '@/server/db';
import { rosterOf } from '@/server/matching';
import type { AttendanceSession } from '@/server/types';

/** Take one class photo or a 10-second video. Only students who opted in are compared, only with this roster. */
export default function CaptureScreen() {
  const { lesson: lessonId } = useLocalSearchParams<{ lesson: string }>();
  const d = useData();
  const demo = useDemo();
  const me = useUserId();
  const [mode, setMode] = useState<'photo' | 'video'>('photo');
  const [otherDevice, setOtherDevice] = useState(false);
  const [photoAnyway, setPhotoAnyway] = useState(false);
  const [camUsable, setCamUsable] = useState(true);
  const lesson = d.lessons.find((l) => l.id === lessonId);
  if (!lesson) return <Screen title="Lesson not found" back />;
  const cls = d.classes.find((c) => c.id === lesson.classId)!;
  const roster = rosterOf(d, cls.id);
  const paused = d.dpia.processingPaused;
  const down = demo.online && demo.server === 'down';
  const prefs = d.teacherPrefs[me];
  const manualFirst = !!prefs?.manualFirst && !photoAnyway;
  const offerManualFirst = !prefs?.manualFirst && !prefs?.asked && (prefs?.manualPicks ?? 0) >= 3;

  function onCapture(uri: string | undefined) {
    const id = createSession(lesson!.id, mode);
    router.replace(`/teacher/session/${id}`);
    // Upload and match in the background; the review screen shows live progress.
    void uploadCapture(id, uri, () => {}).catch(() => {});
  }

  function byHand(reason: NonNullable<AttendanceSession['manualReason']>) {
    recordManualPick(me);
    const id = createSession(lesson!.id, 'manual', reason);
    router.replace(`/teacher/session/${id}`);
  }

  function showQr(reason: NonNullable<AttendanceSession['manualReason']>) {
    const id = createSession(lesson!.id, 'manual', reason);
    openQr(id);
    router.replace(`/teacher/qr/${id}`);
  }

  const fallback = (
    <>
      <Btn kind="primary" label="Mark by hand" onPress={() => byHand('camera')} />
      <Btn label="Show class QR code" onPress={() => showQr('camera')} />
      <Btn kind="ghost" label="Use another device" onPress={() => setOtherDevice((v) => !v)} />
      {otherDevice ? (
        <Card>
          <Txt v="small">Sign in on the classroom PC or another phone with your school account. This lesson is waiting there under Today.</Txt>
        </Card>
      ) : null}
    </>
  );

  return (
    <Screen
      title={`${cls.name} ${lesson.subject}`}
      subtitle={`${lesson.start}–${lesson.end} · room ${lesson.room} · ${roster.length} students`}
      back
      footer={
        manualFirst || (!paused && !camUsable) ? undefined : (
          <Row>
            <Btn style={{ flex: 1 }} label="Mark by hand instead" onPress={() => byHand('chosen')} />
            <Btn style={{ flex: 1 }} label="Class QR code" onPress={() => showQr('chosen')} />
          </Row>
        )
      }>
      {offerManualFirst ? (
        <Banner
          tone="acc"
          title="You've marked by hand 3 times"
          body="Start with manual attendance on this device? You can still take a photo any time."
          action={
            <Row>
              <Btn small kind="primary" label="Yes, start with manual" onPress={() => setManualFirst(me, true)} />
              <Btn small label="No, keep the camera" onPress={() => setManualFirst(me, false)} />
            </Row>
          }
        />
      ) : null}
      {paused ? (
        <Banner tone="bad" title="Face matching is paused by the school DPO" body="Mark the class by hand." />
      ) : manualFirst ? (
        <Card>
          <Txt bold>You start with manual attendance on this device</Txt>
          <Btn kind="primary" label="Mark by hand" onPress={() => byHand('chosen')} />
          <Btn label="Show class QR code" onPress={() => showQr('chosen')} />
          <Row>
            <Btn small kind="ghost" label="Take a photo instead" onPress={() => setPhotoAnyway(true)} />
            <Btn small kind="ghost" label="Turn this off" onPress={() => setManualFirst(me, false)} />
          </Row>
        </Card>
      ) : (
        <>
          {!demo.online ? (
            <Banner tone="warn" title="You're offline" body="The photo will be kept encrypted on this phone and matched when Wi-Fi is back. You can start teaching right after taking it." />
          ) : down ? (
            <Banner tone="bad" title="AttendAI isn't responding" body="It's not your Wi-Fi. A photo is kept on this phone and retried for 10 minutes, or mark by hand now." />
          ) : null}
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'photo', label: '1 photo' },
              { value: 'video', label: '10-second video' },
            ]}
          />
          <Capture
            kind="class"
            mode={mode}
            looks={roster.map((s) => s.look)}
            hint={mode === 'video' ? 'Pan slowly across the room' : 'Stand at the front and get everyone in frame'}
            fallback={fallback}
            onUsableChange={setCamUsable}
            onCapture={onCapture}
          />
          {demo.online && !down && camUsable ? (
            <Txt v="tiny" muted center>
              The photo is uploaded over HTTPS, matched only against the {cls.name} roster and deleted right after.
            </Txt>
          ) : null}
        </>
      )}
    </Screen>
  );
}
