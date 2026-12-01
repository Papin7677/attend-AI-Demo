import { useState } from 'react';

import { Avatar } from '@/components/people';
import { Btn, Card, Chips, Field, List, ListRow, Pill, Screen, Section, Txt } from '@/components/ui';
import { addStaff, setStaffActive } from '@/server/api';
import { useData, useUserId } from '@/server/db';
import type { StaffRole } from '@/server/types';

const ROLES: { value: StaffRole; label: string }[] = [
  { value: 'teacher', label: 'Teacher' },
  { value: 'admin', label: 'Admin' },
  { value: 'dpo', label: 'DPO' },
  { value: 'director', label: 'Director' },
];

/** Staff accounts and roles. Sign-in is through the school's Microsoft or Google accounts with MFA. */
export default function Staff() {
  const d = useData();
  const me = useUserId();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('teacher');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  return (
    <Screen title="Staff" subtitle="Who may see and change attendance">
      <List>
        {d.staff.map((s) => (
          <ListRow
            key={s.id}
            left={<Avatar look={s.look} size={34} dim={!s.active} />}
            title={s.name}
            subtitle={`${ROLES.find((r) => r.value === s.role)?.label} · ${s.email}`}
            right={s.id === me ? <Pill label="You" /> : <Btn small kind={s.active ? 'danger' : 'default'} label={s.active ? 'Deactivate' : 'Activate'} onPress={() => setStaffActive(s.id, !s.active)} />}
          />
        ))}
      </List>
      <Section title="Add a staff member">
        <Card>
          <Field label="Name" value={name} onChangeText={setName} placeholder="Tomáš Král" />
          <Field label="School e-mail" value={email} onChangeText={setEmail} placeholder="t.kral@sos-lipova.cz" autoCapitalize="none" keyboardType="email-address" />
          <Chips value={role} onChange={setRole} options={ROLES} />
          <Btn
            kind="primary"
            busy={busy}
            disabled={!name.trim() || !email.includes('@')}
            label="Add"
            onPress={async () => {
              setBusy(true);
              try {
                await addStaff(name.trim(), email.trim(), role);
                setMsg(`${name} can now sign in with Microsoft SSO and MFA.`);
                setName('');
                setEmail('');
              } catch (e) {
                setMsg(e instanceof Error ? e.message : 'Failed');
              }
              setBusy(false);
            }}
          />
          {msg ? <Txt v="small">{msg}</Txt> : null}
        </Card>
      </Section>
    </Screen>
  );
}
