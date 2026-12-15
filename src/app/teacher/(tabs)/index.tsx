import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/icons';
import { Mount } from '@/components/people';

import { Banner, Btn, List, ListRow, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { dayLabel, hm } from '@/lib/time';
import { processQueue } from '@/server/api';
import { useData, useDemo, useNow, useUserId } from '@/server/db';
import { canMatch, rosterOf } from '@/server/matching';
import { openLesson, sessionChip } from '@/lib/lesson';
import { absenceAlerts, currentLesson, lessonsForDay, type TodayLesson } from '@/server/selectors';
import { usePalette } from '@/theme';

export default function Today() {
  const d = useData();
  const demo = useDemo();
  const me = useUserId();
  const t = useNow(20_000);
  const [busy, setBusy] = useState(false);
  const teacher = d.staff.find((s) => s.id === me)!;
  const { items, weekendFallback } = lessonsForDay(d, me, t);
  const cur = currentLesson(items, t);
  const queued = d.sessions.filter((s) => s.teacherId === me && s.status === 'queued');
  const serverWait = queued.filter((s) => d.queue.find((q) => q.sessionId === s.id)?.reason === 'server').length;
  const ready = d.sessions.filter((s) => s.teacherId === me && s.readyNotice && s.status === 'review');
  const myClasses = [...new Set(d.lessons.filter((l) => l.teacherId === me).map((l) => l.classId))];
  const alerts = absenceAlerts(d, myClasses).slice(0, 3);
  const hour = new Date(t).getHours();
  const mine = d.sessions.filter((s) => s.teacherId === me && s.status === 'confirmed' && s.startedAt >= t - 30 * 86_400_000).sort((a, b) => b.startedAt - a.startedAt);
  const byFace = mine.filter((s) => s.mode !== 'manual' && s.durationMs);
  const savedMin = Math.max(0, Math.round((mine.length * 90 - byFace.reduce((a, s) => a + s.durationMs! / 1000, 0)) / 60));
  // Median rather than the latest lesson: one slow capture should not stand for the month.
  const secs = byFace.map((s) => s.durationMs! / 1000).sort((a, b) => a - b);
  const median = secs.length ? (secs.length % 2 ? secs[(secs.length - 1) / 2] : (secs[secs.length / 2 - 1] + secs[secs.length / 2]) / 2) : 0;

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Txt v="h1">
          {hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, {teacher.name.split(' ')[0]}
        </Txt>
        <Txt v="small" muted>
          Today · {dayLabel(t)}
        </Txt>
      </View>

      {d.dpia.processingPaused ? <Banner tone="bad" title="Face matching is paused by the school DPO" body="Take attendance by hand. Everything else works as usual." /> : null}

      {ready.map((s) => {
        const l = d.lessons.find((x) => x.id === s.lessonId)!;
        return (
          <Banner
            key={s.id}
            tone={s.mode === 'manual' ? 'warn' : 'acc'}
            title={`${d.classes.find((c) => c.id === s.classId)!.name} ${l.subject}: ${s.mode === 'manual' ? 'please mark by hand' : 'list ready to review'}`}
            body={s.mode === 'manual' ? s.note : `Matched at ${hm(s.photoDeletedAt ?? t)}; the photo is deleted.`}
            action={<Btn small kind="primary" label="Review" onPress={() => router.push(`/teacher/session/${s.id}`)} style={{ alignSelf: 'flex-start' }} />}
          />
        );
      })}

      {queued.length ? (
        <Banner
          tone="warn"
          title={`${queued.length} capture${queued.length > 1 ? 's' : ''} waiting ${serverWait === queued.length ? 'for our server' : 'to be matched'}`}
          body={!demo.online ? 'Saved and encrypted on this phone. They are matched and deleted as soon as Wi-Fi is back.' : serverWait ? "AttendAI isn't responding (not your Wi-Fi). Retrying automatically; after 10 minutes you mark by hand." : 'You are back online. Matching starts by itself, or match them now.'}
          action={demo.online ? <Btn small kind="primary" busy={busy} label="Match now" onPress={async () => { setBusy(true); await processQueue(); setBusy(false); }} style={{ alignSelf: 'flex-start' }} /> : null}
        />
      ) : null}

      {weekendFallback ? <Banner tone="acc" title="No lessons today" body="Showing Monday's timetable so you can still try everything." /> : null}

      {cur ? <LessonCard item={cur} now={t} /> : <Banner tone="off" title="No lessons in your timetable" />}
      {byFace.length ? (
        <Txt v="small" muted style={{ fontVariant: ['tabular-nums'] }}>
          Photo to confirmed list: {median.toFixed(1)}{'\u00a0'}s median over {byFace.length} lessons · about <Txt v="small" bold>{savedMin}{'\u00a0'}min</Txt> of teaching time saved in 30 days (demo data)
        </Txt>
      ) : null}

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
    </Screen>
  );
}

function LessonCard({ item, now }: { item: TodayLesson; now: number }) {
  const p = usePalette();
  const { width } = useWindowDimensions();
  const d = useData();
  const cls = d.classes.find((c) => c.id === item.lesson.classId)!;
  const roster = rosterOf(d, cls.id);
  const face = roster.filter((s) => canMatch(d, s.id)).length;
  const running = now >= item.startsAt - 10 * 60000 && now <= item.endsAt;
  const label = running ? 'Now' : item.startsAt > now ? 'Next' : 'Ended';
  const s = item.session;
  const action = !s ? 'Take attendance' : s.status === 'confirmed' ? 'View record' : s.status === 'queued' ? 'Open queued capture' : 'Continue review';
  // The class as a tablo: the first faces of the roster in oval mounts; students marked by hand are shown dimmed.
  const wide = width >= 760;
  const shown = wide ? 10 : 5;
  const mount = wide ? 58 : 44;
  return (
    <View style={{ backgroundColor: p.shell, borderRadius: 16, padding: 20, gap: 14 }}>
      <View style={{ gap: 4 }}>
        <Row style={{ alignItems: 'flex-start' }}>
          <Txt style={{ flex: 1, fontSize: 32, fontWeight: '800', letterSpacing: -0.6 }} color={p.shellInk}>
            {cls.name} {item.lesson.subject}
          </Txt>
          <Row gap={4} style={{ paddingTop: 8 }}>
            <Icon name="clock" color={p.gilt} size={15} weight={2.2} />
            <Txt v="small" color={p.gilt} bold>
              {label}
            </Txt>
          </Row>
        </Row>
        <Txt v="small" color={p.shellMuted} style={{ fontVariant: ['tabular-nums'] }}>
          {[`${item.lesson.start}–${item.lesson.end}`, `Room ${item.lesson.room}`, `${roster.length} students`, `${face} by face`, `${roster.length - face} by hand`].map((x) => x.replace(/ /g, '\u00a0')).join(' · ')}
        </Txt>
      </View>
      <Row gap={wide ? 12 : 8} style={{ alignItems: 'flex-start' }}>
        {roster.slice(0, shown).map((st) => (
          <View key={st.id} style={{ alignItems: 'center', gap: 4, width: mount + 6 }}>
            <Mount look={st.look} width={mount} dim={!canMatch(d, st.id)} />
            <Txt v="tiny" color={p.shellInk} numberOfLines={1}>
              {st.first}
            </Txt>
          </View>
        ))}
        {roster.length > shown ? (
          <Txt v="small" color={p.shellMuted} bold style={{ alignSelf: 'center', marginLeft: 2, marginBottom: 18 }}>
            +{roster.length - shown}
          </Txt>
        ) : null}
      </Row>
      <Btn kind="gilt" label={action} onPress={() => openLesson(item)} style={{ alignSelf: width >= 760 ? 'flex-start' : 'stretch', paddingHorizontal: 22 }} />
    </View>
  );
}
