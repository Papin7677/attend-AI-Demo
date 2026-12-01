import { useLocalSearchParams } from 'expo-router';

import { Btn, Card, Pill, Screen, Section, Txt } from '@/components/ui';
import { exportFile } from '@/lib/export';
import { dateTime } from '@/lib/time';
import { setIncidentStatus } from '@/server/api';
import { useData, useNow } from '@/server/db';
import { mono, usePalette } from '@/theme';

/** Incident with the GDPR Art. 33 72-hour clock and a pre-filled breach report. */
export default function Incident() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePalette();
  const d = useData();
  const t = useNow(1000);
  const i = d.incidents.find((x) => x.id === id);
  if (!i) return <Screen title="Incident not found" back />;
  const left = Math.max(0, i.openedAt + 72 * 3600_000 - t) / 1000;
  const hh = String(Math.floor(left / 3600)).padStart(2, '0');
  const mm = String(Math.floor((left % 3600) / 60)).padStart(2, '0');
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  const report = `PERSONAL DATA BREACH NOTIFICATION (GDPR Art. 33)
Controller: ${d.school.name}
Processor: AttendAI
Detected: ${dateTime(i.openedAt)}

What happened: ${i.what}
Data and people affected: ${i.data}
Measures taken: ${i.measures}
Likely consequences: low; attendance records only, no special category data accessed.
Contact: ${d.staff.find((s) => s.role === 'dpo')?.name}, ${d.staff.find((s) => s.role === 'dpo')?.email}`;

  return (
    <Screen
      title="Incident"
      subtitle={i.title}
      back
      footer={
        <>
          <Btn label="Download breach report" onPress={() => exportFile(`breach-report-${i.id}.txt`, report, 'text/plain')} />
          {i.status === 'open' ? <Btn kind="primary" label="Mark ÚOOÚ notified" onPress={() => setIncidentStatus(i.id, 'notified')} /> : null}
          {i.status === 'notified' ? <Btn label="Close incident" onPress={() => setIncidentStatus(i.id, 'closed')} /> : null}
        </>
      }>
      <Card tone={i.status === 'open' ? 'bad' : 'ok'} style={{ alignItems: 'center' }}>
        <Pill label={i.status === 'open' ? 'Open' : i.status === 'notified' ? `Authority notified ${dateTime(i.notifiedAt!)}` : 'Closed'} tone={i.status === 'open' ? 'bad' : 'ok'} />
        {i.status === 'open' ? (
          <>
            <Txt v="small">Time left to notify the authority</Txt>
            <Txt style={{ ...mono, fontSize: 34 }} color={p.bad}>
              {hh}:{mm}:{ss}
            </Txt>
          </>
        ) : null}
      </Card>
      <Section title="Pre-filled report">
        <Card>
          <Txt v="small" style={{ fontFamily: 'monospace' }}>
            {report}
          </Txt>
        </Card>
      </Section>
    </Screen>
  );
}
