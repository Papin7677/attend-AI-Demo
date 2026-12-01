import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Capture } from '@/components/camera';
import { Banner, Btn, Screen, Segmented, Txt } from '@/components/ui';
import { createSession, uploadCapture } from '@/server/api';
import { useData, useDemo } from '@/server/db';
import { rosterOf } from '@/server/matching';

/** Take one class photo or a 10-second video. Only students who opted in are compared, only with this roster. */
export default function CaptureScreen() {
  const { lesson: lessonId } = useLocalSearchParams<{ lesson: string }>();
  const d = useData();
  const demo = useDemo();
  const [mode, setMode] = useState<'photo' | 'video'>('photo');
  const lesson = d.lessons.find((l) => l.id === lessonId);
  if (!lesson) return <Screen title="Lesson not found" back />;
  const cls = d.classes.find((c) => c.id === lesson.classId)!;
  const roster = rosterOf(d, cls.id);
  const paused = d.dpia.processingPaused;

  function onCapture(uri: string | undefined) {
    const id = createSession(lesson!.id, mode);
    router.replace(`/teacher/session/${id}`);
    // Upload and match in the background; the review screen shows live progress.
    void uploadCapture(id, uri, () => {}).catch(() => {});
  }

  return (
    <Screen
      title={`${cls.name} ${lesson.subject}`}
      subtitle={`${lesson.start}–${lesson.end} · room ${lesson.room} · ${roster.length} students`}
      back
      footer={
        <Btn
          label="Mark by hand instead (no photo)"
          onPress={() => {
            const id = createSession(lesson.id, 'manual');
            router.replace(`/teacher/session/${id}`);
          }}
        />
      }>
      {paused ? (
        <Banner tone="bad" title="Face matching is paused by the school DPO" body="Mark the class by hand." />
      ) : (
        <>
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
            onCapture={onCapture}
          />
          <Txt v="tiny" muted center>
            {demo.online ? 'The photo is uploaded over HTTPS, matched only against the ' + cls.name + ' roster and deleted right after.' : 'Offline: the capture is saved encrypted on this phone and matched when Wi-Fi is back.'}
          </Txt>
        </>
      )}
    </Screen>
  );
}
