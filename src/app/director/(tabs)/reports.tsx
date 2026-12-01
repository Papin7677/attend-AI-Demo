import { Btn, List, ListRow, Pill, Screen, Section, Txt, pct } from '@/components/ui';
import { exportFile } from '@/lib/export';
import { logExport } from '@/server/api';
import { useData } from '@/server/db';
import { absenceAlerts, absenceReport } from '@/server/selectors';

/** Absence data for MŠMT (collected from secondary schools twice a year) and absence alerts. */
export default function Reports() {
  const d = useData();
  const rows = absenceReport(d);
  const alerts = absenceAlerts(d);

  async function exportMsmt() {
    const csv = ['class,students,lessons_recorded,absences,absence_rate', ...rows.map((r) => [r.cls.name, r.students, r.lessons, r.absences, (r.rate * 100).toFixed(1)].join(','))].join('\n');
    await exportFile(`msmt-absence-${d.school.id}.csv`, csv, 'text/csv');
    logExport('absence report for MŠMT (CSV)');
  }

  return (
    <Screen title="Reports" subtitle="Clean absence data, no retyping" right={<Btn small kind="primary" label="Export for MŠMT" onPress={exportMsmt} />}>
      <Section title="Absence by class (this half-year)">
        <List>
          {rows.map((r) => (
            <ListRow key={r.cls.id} title={`${r.cls.name} · ${r.students} students`} subtitle={`${r.lessons} lessons recorded · ${r.absences} absences`} right={<Pill label={pct(r.rate, 1)} tone={r.rate > 0.1 ? 'warn' : 'ok'} />} />
          ))}
        </List>
      </Section>
      <Section title={`Absence alerts ≥ 15 % (${alerts.length})`}>
        <List>
          {alerts.length ? alerts.slice(0, 15).map((a) => <ListRow key={a.student.id} title={`${a.student.first} ${a.student.last} · ${d.classes.find((c) => c.id === a.student.classId)?.name}`} subtitle={`Absent ${a.absent} of ${a.lessons} lessons`} right={<Pill label={pct(a.rate)} tone="bad" />} />) : <ListRow title="No students over the threshold" />}
        </List>
      </Section>
      <Txt v="tiny" muted>
        Data comes from confirmed lessons, the same records sent to {d.school.sis}. {d.licence.plan === 'premium' ? 'Parents get absence notifications through the class book.' : 'Parent notifications and analytics alerts are part of Premium.'}
      </Txt>
    </Screen>
  );
}
