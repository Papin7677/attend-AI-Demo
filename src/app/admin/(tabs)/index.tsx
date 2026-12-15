import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Bar, Btn, Card, List, ListRow, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { dateTime } from '@/lib/time';
import { syncFromSis } from '@/server/api';
import { useData } from '@/server/db';
import { consentStats } from '@/server/selectors';
import { usePalette } from '@/theme';

/** School admin: rosters and timetable from the school information system. */
export default function AdminClasses() {
  const p = usePalette();
  const d = useData();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const leavers = d.students.filter((s) => s.status === 'left');
  return (
    <Screen title="Classes and rosters" subtitle={d.school.name}>
      <Card>
        <Row>
          <View style={{ flex: 1 }}>
            <Txt bold>{d.school.sis}</Txt>
            <Txt v="tiny" muted>
              Rosters, timetable and leavers · last sync {dateTime(d.school.lastSisSync)}
            </Txt>
          </View>
          <Btn
            small
            kind="primary"
            busy={busy}
            label="Sync now"
            onPress={async () => {
              setBusy(true);
              try {
                setMsg(await syncFromSis());
              } catch (e) {
                setMsg(e instanceof Error ? e.message : 'Sync failed');
              }
              setBusy(false);
            }}
          />
        </Row>
        {msg ? <Txt v="small">{msg}</Txt> : null}
      </Card>
      <Section title="Classes">
        <List>
          {d.classes.map((c) => {
            const s = consentStats(d, c.id);
            return (
              <View key={c.id}>
                <ListRow
                  title={`${c.name} · ${s.total} students`}
                  subtitle={`${s.enrolled} enrolled · ${s.awaitingEnrol} to enrol · ${s.pending} undecided · ${s.optedOut + s.withdrawn} opted out`}
                  onPress={() => router.push(`/admin/class/${c.id}`)}
                />
                <View style={{ paddingHorizontal: 12, paddingBottom: 10 }}>
                  <Bar parts={[{ value: s.enrolled, color: p.accent }, { value: s.awaitingEnrol, color: p.accentMid }, { value: s.pending, color: p.warn }, { value: s.optedOut + s.withdrawn, color: p.off }]} />
                </View>
              </View>
            );
          })}
        </List>
      </Section>
      {leavers.length ? (
        <Section title="Leavers (from SIS)">
          <List>
            {leavers.map((s) => (
              <ListRow key={s.id} title={`${s.first} ${s.last}`} subtitle={`Left ${dateTime(s.leftAt!)} · face template deleted 30 days after leaving`} right={<Pill label={d.templates[s.id] ? 'Template pending deletion' : 'No template'} tone={d.templates[s.id] ? 'warn' : 'off'} />} />
            ))}
          </List>
        </Section>
      ) : null}
    </Screen>
  );
}
