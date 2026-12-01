import { router } from 'expo-router';
import { useState } from 'react';

import { Btn, Chips, Empty, List, ListRow, Pill, Screen, Section } from '@/components/ui';
import { exportFile } from '@/lib/export';
import { sessionChip } from '@/lib/lesson';
import { dateLabelFromYmd } from '@/lib/time';
import { logExport, sessionCsv } from '@/server/api';
import { useData, useUserId } from '@/server/db';

/** Attendance records for the teacher's lessons, newest first. */
export default function Records() {
  const d = useData();
  const me = useUserId();
  const [cls, setCls] = useState('all');
  const myClasses = [...new Set(d.lessons.filter((l) => l.teacherId === me).map((l) => l.classId))].sort();
  const list = d.sessions
    .filter((s) => s.teacherId === me && (cls === 'all' || s.classId === cls))
    .sort((a, b) => b.startedAt - a.startedAt);
  const byDate = new Map<string, typeof list>();
  for (const s of list) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);

  async function exportAll() {
    const confirmed = list.filter((s) => s.status === 'confirmed');
    const csv = confirmed.map((s, i) => (i === 0 ? sessionCsv(d, s) : sessionCsv(d, s).split('\n').slice(1).join('\n'))).join('\n');
    await exportFile(`attendance-${cls}.csv`, csv, 'text/csv');
    logExport(`${confirmed.length} attendance records (${cls === 'all' ? 'all classes' : d.classes.find((c) => c.id === cls)?.name}) as CSV`);
  }

  return (
    <Screen title="Records" right={<Btn small label="Export CSV" onPress={exportAll} />}>
      <Chips value={cls} onChange={setCls} options={[{ value: 'all', label: 'All classes' }, ...myClasses.map((c) => ({ value: c, label: d.classes.find((x) => x.id === c)!.name }))]} />
      {list.length === 0 ? <Empty title="No records yet" body="Confirmed attendance appears here." /> : null}
      {[...byDate.entries()].map(([date, items]) => (
        <Section key={date} title={dateLabelFromYmd(date)}>
          <List>
            {items.map((s) => {
              const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
              const chip = sessionChip(s);
              const sync = s.sync.status === 'sent' ? 'sent to ' + (s.sync.system ?? d.school.sis) : s.sync.status === 'csv' ? 'CSV exported' : s.status === 'confirmed' ? 'not exported yet' : '';
              return (
                <ListRow
                  key={s.id}
                  title={`${d.classes.find((c) => c.id === s.classId)!.name} ${lesson.subject} · ${lesson.start}`}
                  subtitle={[s.mode === 'manual' ? 'by hand' : s.mode === 'video' ? 'video' : 'photo', s.durationMs ? `${(s.durationMs / 1000).toFixed(1)} s` : '', sync, s.editedAfterConfirm ? 'edited' : ''].filter(Boolean).join(' · ')}
                  right={<Pill label={chip.label} tone={chip.tone} />}
                  onPress={() => router.push(`/teacher/session/${s.id}`)}
                />
              );
            })}
          </List>
        </Section>
      ))}
    </Screen>
  );
}
