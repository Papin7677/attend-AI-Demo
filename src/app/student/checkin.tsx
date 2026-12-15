import { useState } from 'react';

import { Banner, Btn, Card, Screen, Status, Txt } from '@/components/ui';
import { hm } from '@/lib/time';
import { checkInQr, openQrFor } from '@/server/api';
import { useData, useNow, useUserId } from '@/server/db';

/**
 * Class QR check-in. On a real phone this opens the camera and reads the teacher's code; the demo cannot scan,
 * so it lists the class QR codes open for the student's class right now.
 */
export default function CheckIn() {
  const d = useData();
  const me = useUserId();
  const t = useNow(5000);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const st = d.students.find((s) => s.id === me)!;
  const cls = d.classes.find((c) => c.id === st.classId)!;
  const open = openQrFor(d, st.classId, t);

  return (
    <Screen title="Scan class QR code" subtitle={cls.name} back>
      <Txt v="tiny" muted>
        Demo: scanning is simulated. These are the class QR codes your teacher is showing right now.
      </Txt>
      {open.length ? (
        open.map((s) => {
          const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
          const done = s.marks[me]?.present && s.marks[me]?.method === 'qr';
          return done ? (
            <Status key={s.id} icon="check" title={`You're checked in to ${lesson.subject}`} body="Your teacher still confirms the list." />
          ) : (
            <Card key={s.id}>
              <Txt bold>
                {cls.name} {lesson.subject} · {lesson.start}
              </Txt>
              <Txt v="small" muted>
                Code shown since {hm(s.qr!.openedAt)} in room {lesson.room}
              </Txt>
              <Btn
                kind="primary"
                busy={busy === s.id}
                label="I'm here"
                onPress={async () => {
                  setBusy(s.id);
                  setErr('');
                  try {
                    await checkInQr(s.id, me);
                  } catch (e) {
                    setErr(e instanceof Error ? e.message : 'Check-in failed');
                  }
                  setBusy('');
                }}
              />
            </Card>
          );
        })
      ) : (
        <Banner tone="off" title={`No class QR code is open for ${cls.name} right now`} body="Your teacher shows it at the start of the lesson when the camera can't be used." />
      )}
      {err ? <Banner tone="bad" title={err} /> : null}
    </Screen>
  );
}
