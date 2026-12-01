import { router } from 'expo-router';

import { czk, licenceCost } from '@/lib/pricing';
import { dateTime } from '@/lib/time';
import { signOut } from '@/server/api';
import { useData, useUserId } from '@/server/db';

import { Avatar } from './people';
import { Btn, Card, List, ListRow, Pill, Row, Screen, Section, Txt } from './ui';

/** Account screen shared by all staff roles. */
export function AccountScreen() {
  const d = useData();
  const uid = useUserId();
  const me = d.staff.find((s) => s.id === uid);
  const students = d.students.filter((s) => s.status === 'active').length;
  return (
    <Screen title="Account">
      {me ? (
        <Card>
          <Row gap={12}>
            <Avatar look={me.look} size={52} />
            <Row style={{ flex: 1, flexDirection: 'column', alignItems: 'flex-start' }} gap={2}>
              <Txt v="h3">{me.name}</Txt>
              <Txt v="small" muted>
                {me.email}
              </Txt>
              <Pill label={`${me.provider === 'microsoft' ? 'Microsoft' : 'Google'} SSO · MFA on`} tone="ok" />
            </Row>
          </Row>
        </Card>
      ) : null}
      <Section title="School">
        <List>
          <ListRow title={d.school.name} subtitle="Data controller · AttendAI is the processor under the DPA" />
          <ListRow title={`Licence: ${d.licence.plan === 'premium' ? 'Premium' : 'Standard'}${d.licence.current.pilot ? ' (free pilot)' : ''}`} subtitle={`${students} students on rosters · ${czk(licenceCost(d.licence.plan, students))} per year after the pilot`} />
          <ListRow title={`School information system: ${d.school.sis}`} subtitle={`Last sync ${dateTime(d.school.lastSisSync)} · ${d.licence.plan === 'premium' ? 'live API sync' : 'CSV export'}`} />
          <ListRow title="Data location" subtitle="AWS Frankfurt (EU), backups in Ireland. No third-party face API." />
        </List>
      </Section>
      <Section title="What AttendAI never does">
        <Card>
          <Txt v="small">No emotion or attention analysis (banned in education by the AI Act). No search across the school or in corridors. No exams, proctoring or discipline. No model training on student faces.</Txt>
        </Card>
      </Section>
      <Btn label="Demo controls" onPress={() => router.push('/demo')} />
      <Btn
        kind="danger"
        label="Sign out"
        onPress={() => {
          signOut();
          router.replace('/');
        }}
      />
    </Screen>
  );
}
