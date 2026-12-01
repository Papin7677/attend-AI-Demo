import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Banner, Btn, List, ListRow, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { dayLabel, hm } from '@/lib/time';
import { processQueue } from '@/server/api';
import { useData, useDemo, useNow, useUserId } from '@/server/db';
import { canMatch, rosterOf } from '@/server/matching';
import { openLesson, sessionChip } from '@/lib/lesson';
import { absenceAlerts, currentLesson, lessonsForDay, type TodayLesson } from '@/server/selectors';
import { usePalette } from '@/theme';

export default function Today() {
  const p = usePalette();
  const d = useData();
  const demo = useDemo();
  const me = useUserId();
  const t = useNow(20_000);
  const [busy, setBusy] = useState(false);
  const teacher = d.staff.find((s) => s.id === me)!;
  const { items, weekendFallback } = lessonsForDay(d, me, t);
  const cur = currentLesson(items, t);
  const queued = d.sessions.filter((s) => s.teacherId === me && s.status === 'queued');
  const myClasses = [...new Set(d.lessons.filter((l) => l.teacherId === me).map((l) => l.classId))];
  const alerts = absenceAlerts(d, myClasses).slice(0, 3);
  const hour = new Date(t).getHours();

  return (
    <Screen>
      <View>
        <Txt v="small" muted>
          {hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, {teacher.name.split(' ')[0]}
        </Txt>
        <Txt v="h1">Today · {dayLabel(t)}</Txt>
      </View>

      {d.dpia.processingPaused ? <Banner tone="bad" title="Face matching is paused by the school DPO" body="Take attendance by hand. Everything else works as usual." /> : null}

      {queued.length ? (
        <Banner
          tone="warn"
          title={`${queued.length} capture${queued.length > 1 ? 's' : ''} waiting for the network`}
          body={demo.online ? 'You are back online. Match them now.' : 'Saved and encrypted on this phone. They are matched and deleted as soon as Wi-Fi is back.'}
          action={demo.online ? <Btn small kind="primary" busy={busy} label="Match now" onPress={async () => { setBusy(true); await processQueue(); setBusy(false); }} style={{ alignSelf: 'flex-start' }} /> : null}
        />
      ) : null}

      {weekendFallback ? <Banner tone="acc" title="No lessons today" body="Showing Monday's timetable so you can still try everything." /> : null}

      {cur ? <LessonCard item={cur} now={t} /> : <Banner tone="off" title="No lessons in your timetable" />}

      <Section title="Your lessons">
        <List>
          {items.map((it) => {
            const chip = sessionChip(it.session);
            return (
              <ListRow
                key={it.lesson.id}
                title={`${d.classes.find((c) => c.id === it.lesson.classId)!.name} ${it.lesson.subject}`}
                subtitle={`${it.lesson.start}–${it.lesson.end} · room ${it.lesson.room}`}
                right={<Pill label={chip.label} tone={chip.tone} />}
                onPress={() => openLesson(it)}
              />
            );
          })}
        </List>
        <Txt v="tiny" muted>
          Timetable synced from {d.school.sis} at {hm(d.school.lastSisSync)}.
        </Txt>
      </Section>

      {alerts.length ? (
        <Section title="Absence alerts (≥ 15 %)">
          <List>
            {alerts.map((a) => (
              <ListRow
                key={a.student.id}
                title={`${a.student.first} ${a.student.last} · ${d.classes.find((c) => c.id === a.student.classId)!.name}`}
                subtitle={`Absent ${a.absent} of ${a.lessons} lessons`}
                right={<Pill label={`${Math.round(a.rate * 100)} %`} tone="bad" />}
                onPress={() => router.push(`/teacher/class/${a.student.classId}`)}
              />
            ))}
          </List>
        </Section>
      ) : null}
      <View style={{ height: 4, backgroundColor: p.bg }} />
    </Screen>
  );
}

function LessonCard({ item, now }: { item: TodayLesson; now: number }) {
  const p = usePalette();
  const d = useData();
  const cls = d.classes.find((c) => c.id === item.lesson.classId)!;
  const roster = rosterOf(d, cls.id);
  const face = roster.filter((s) => canMatch(d, s.id)).length;
  const running = now >= item.startsAt - 10 * 60000 && now <= item.endsAt;
  const label = running ? 'NOW' : item.startsAt > now ? 'NEXT' : 'ENDED';
  const s = item.session;
  const action = !s ? 'Take attendance' : s.status === 'confirmed' ? 'View record' : s.status === 'queued' ? 'Open queued capture' : 'Continue review';
  return (
    <View style={{ backgroundColor: p.accent, borderRadius: 16, padding: 16, gap: 10 }}>
      <Row>
        <Txt v="tiny" color={p.accentInk} bold>
          {label} · {item.lesson.start}–{item.lesson.end}
        </Txt>
        <View style={{ flex: 1 }} />
        <Txt v="small" color={p.accentInk}>
          Room {item.lesson.room}
        </Txt>
      </Row>
      <Txt v="h1" color={p.accentInk}>
        {cls.name} {item.lesson.subject}
      </Txt>
      <Txt v="small" color={p.accentInk} style={{ opacity: 0.85 }}>
        {roster.length} students · {face} by face · {roster.length - face} by hand
      </Txt>
      <Btn kind="inverse" label={action} onPress={() => openLesson(item)} />
    </View>
  );
}
