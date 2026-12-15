import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { Avatar } from '@/components/people';
import { Btn, List, ListRow, Pill, Screen, Section, Txt } from '@/components/ui';
import { hash, rng } from '@/lib/rng';
import { hm } from '@/lib/time';
import { closeQr } from '@/server/api';
import { useData, useNow } from '@/server/db';
import { rosterOf } from '@/server/matching';
import { tabular, usePalette } from '@/theme';

const N = 25;
const ROTATE_S = 30;

/** Is (x, y) inside one of the three corner finder squares of a QR code? */
function finder(x: number, y: number): boolean | null {
  for (const [ox, oy] of [
    [0, 0],
    [N - 7, 0],
    [0, N - 7],
  ]) {
    const dx = x - ox;
    const dy = y - oy;
    if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) {
      const edge = dx === 0 || dy === 0 || dx === 6 || dy === 6;
      const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
      return edge || core;
    }
    if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) return false;
  }
  return null;
}

/** A QR-style code drawn from a token. Demo only: students "scan" it from their own Attendance tab. */
function QrCode({ token, size }: { token: string; size: number }) {
  const cells = useMemo(() => {
    const r = rng(hash(token));
    const out: [number, number][] = [];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const f = finder(x, y);
        if (f ?? r() < 0.48) out.push([x, y]);
      }
    return out;
  }, [token]);
  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${N + 4} ${N + 4}`}>
      <Rect x={-2} y={-2} width={N + 4} height={N + 4} fill="#fff" />
      {cells.map(([x, y]) => (
        <Rect key={`${x}.${y}`} x={x} y={y} width={1.02} height={1.02} fill="#111" />
      ))}
    </Svg>
  );
}

/** Full-screen class QR code for check-in when the camera can't be used or the teacher prefers it. */
export default function ClassQr() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePalette();
  const d = useData();
  const t = useNow(1000);
  const s = d.sessions.find((x) => x.id === id);
  if (!s) return <Screen title="Lesson not found" back />;
  const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
  const cls = d.classes.find((c) => c.id === s.classId)!;
  const roster = rosterOf(d, s.classId);
  const slot = Math.floor(t / (ROTATE_S * 1000));
  const left = ROTATE_S - Math.floor((t / 1000) % ROTATE_S);
  const checkedIn = roster.filter((st) => s.marks[st.id]?.method === 'qr').sort((a, b) => (s.marks[b.id].at ?? 0) - (s.marks[a.id].at ?? 0));

  return (
    <Screen
      title={`${cls.name} ${lesson.subject} · class QR`}
      subtitle={`Opened ${s.qr ? hm(s.qr.openedAt) : ''} · ${checkedIn.length} of ${roster.length} checked in`}
      back
      footer={
        <Btn
          kind="primary"
          label={`Close QR and review · ${checkedIn.length} checked in`}
          onPress={() => {
            closeQr(s.id);
            router.replace(`/teacher/session/${s.id}`);
          }}
        />
      }>
      <View style={{ alignItems: 'center', gap: 8, backgroundColor: p.shell, borderRadius: 16, padding: 20 }}>
        <View style={{ borderRadius: 12, overflow: 'hidden' }}>
          <QrCode token={`${s.id}|${slot}`} size={240} />
        </View>
        <Txt v="small" color={p.shellInk} center>
          {'Scan with your phone and tap "I\'m here".'}
        </Txt>
        <Txt v="tiny" color={p.shellMuted} style={tabular}>
          New code in {left} s · works only during this lesson
        </Txt>
      </View>
      <Txt v="tiny" muted>
        The code changes every 30 seconds, so a photo of it sent to a friend at home stops working. You still confirm the list. In the demo, sign in as a {cls.name} student and open Attendance → Scan class QR code.
      </Txt>
      <Section title={`Checked in (${checkedIn.length})`}>
        <List>
          {checkedIn.length ? (
            checkedIn.map((st) => <ListRow key={st.id} left={<Avatar look={st.look} size={32} />} title={`${st.first} ${st.last}`} subtitle={`Checked in at ${hm(s.marks[st.id].at ?? t)}`} right={<Pill label="QR" tone="ok" />} />)
          ) : (
            <ListRow title="Nobody yet" subtitle="Check-ins appear here as students scan." />
          )}
        </List>
      </Section>
    </Screen>
  );
}
