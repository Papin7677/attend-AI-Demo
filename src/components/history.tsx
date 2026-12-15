import type { ReactNode } from 'react';

import { methodLabel } from '@/lib/lesson';
import { dateLabelFromYmd } from '@/lib/time';
import { useData } from '@/server/db';
import { canMatch } from '@/server/matching';
import { studentAbsence } from '@/server/selectors';

import { Avatar } from './people';
import { Card, Empty, Figures, Figure, List, ListRow, Pill, Row, Screen, Section, Txt, pct } from './ui';

/** A student's own attendance (also shown to their parent). */
export function AttendanceHistory({ studentId, who, top }: { studentId: string; who: 'student' | 'parent'; top?: ReactNode }) {
  const d = useData();
  const st = d.students.find((s) => s.id === studentId);
  if (!st) return <Screen title="Attendance" />;
  const sessions = d.sessions.filter((s) => s.status === 'confirmed' && s.marks[st.id]).sort((a, b) => b.startedAt - a.startedAt);
  const a = studentAbsence(d, st.id);
  const byFace = canMatch(d, st.id);
  return (
    <Screen title={who === 'student' ? 'My attendance' : `${st.first}'s attendance`} subtitle={`${d.classes.find((c) => c.id === st.classId)?.name} · ${d.school.name}`}>
      {top}
      {who === 'parent' ? (
        <Card>
          <Row gap={12}>
            <Avatar look={st.look} size={44} />
            <Txt v="h3">
              {st.first} {st.last}
            </Txt>
          </Row>
        </Card>
      ) : null}
      <Figures>
        <Figure value={pct(1 - a.rate)} label={`Present over ${a.lessons} lessons`} tone={a.rate >= 0.15 ? 'bad' : 'ok'} />
        <Figure value={a.absent} label="Absences" />
      </Figures>
      <Txt v="tiny" muted>
        {byFace ? 'Counted present from the class photo; the teacher confirms every list.' : 'Marked by the teacher by hand.'} The official record is in {d.school.sis}.
      </Txt>
      <Section title="Lessons">
        {sessions.length ? (
          <List>
            {sessions.slice(0, 40).map((s) => {
              const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
              const m = s.marks[st.id];
              return <ListRow key={s.id} title={`${lesson.subject} · ${dateLabelFromYmd(s.date)} ${lesson.start}`} subtitle={methodLabel(m)} right={<Pill label={m.present ? (m.method === 'late' ? 'Late' : 'Present') : 'Absent'} tone={m.present ? 'ok' : 'bad'} />} />;
            })}
          </List>
        ) : (
          <Empty title="No lessons recorded yet" />
        )}
      </Section>
    </Screen>
  );
}
