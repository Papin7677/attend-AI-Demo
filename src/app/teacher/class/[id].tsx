import { useLocalSearchParams } from 'expo-router';

import { Avatar } from '@/components/people';
import { Figures, Figure, List, ListRow, Pill, Screen, Section, Txt, pct } from '@/components/ui';
import { useData } from '@/server/db';
import { canMatch, rosterOf } from '@/server/matching';
import { ABSENCE_ALERT, classAttendance, consentStats, studentAbsence } from '@/server/selectors';

/** Class report for the teacher: attendance rate, absences per student, alerts. */
export default function ClassDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useData();
  const cls = d.classes.find((c) => c.id === id);
  if (!cls) return <Screen title="Class not found" back />;
  const roster = rosterOf(d, cls.id);
  const a = classAttendance(d, cls.id);
  const c = consentStats(d, cls.id);
  const rows = roster.map((s) => ({ s, ...studentAbsence(d, s.id) })).sort((x, y) => y.rate - x.rate || x.s.last.localeCompare(y.s.last));
  return (
    <Screen title={`Class ${cls.name}`} subtitle={`${roster.length} students`} back>
      <Figures>
        <Figure value={pct(a.rate)} label={`Attendance over ${a.sessions} lessons`} />
        <Figure value={`${c.enrolled}/${c.total}`} label="Marked by face" />
      </Figures>
      <Section title="Students">
        <List>
          {rows.map(({ s, absent, lessons, rate }) => (
            <ListRow
              key={s.id}
              left={<Avatar look={s.look} size={32} />}
              title={`${s.first} ${s.last}`}
              subtitle={`Absent ${absent} of ${lessons} · ${canMatch(d, s.id) ? 'face' : 'by hand'}`}
              right={lessons >= 4 && rate >= ABSENCE_ALERT ? <Pill label={pct(rate)} tone="bad" /> : <Pill label={pct(rate)} tone="off" />}
            />
          ))}
        </List>
      </Section>
      <Txt v="tiny" muted>
        Alert threshold: {pct(ABSENCE_ALERT)} of lessons missed. {d.licence.plan === 'premium' ? 'Parents are notified of absences through the class book.' : 'Parent notifications come with the Premium plan.'}
      </Txt>
    </Screen>
  );
}
