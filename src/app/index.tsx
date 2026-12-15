import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Mark } from '@/components/icons';
import { Avatar } from '@/components/people';
import { Btn, List, ListRow, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { signIn } from '@/server/api';
import { useData, useSession } from '@/server/db';
import { canMatch } from '@/server/matching';
import { IDS } from '@/server/seed';
import type { Role, Staff } from '@/server/types';
import { tabular, usePalette } from '@/theme';

export const HOME: Record<Role, string> = { teacher: '/teacher', admin: '/admin', dpo: '/dpo', director: '/director', student: '/student', parent: '/parent' };

const ROLE_LABEL: Record<Staff['role'], string> = { teacher: 'Teacher', admin: 'School admin (IT)', dpo: 'Data protection officer', director: 'Director' };

export default function SignIn() {
  const p = usePalette();
  const session = useSession();
  const db = useData();
  const { students, parents, consents } = db;
  const staff = db.staff.filter((s) => s.active);
  const [mfa, setMfa] = useState<Staff | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Redirect href={HOME[session.role] as never} />;

  const adult = students.find((s) => s.classId === '4B' && s.status === 'active' && canMatch(db, s.id));
  const studentPicks = [IDS.alex, IDS.ondrej, IDS.klara, adult?.id].filter(Boolean).map((id) => students.find((s) => s.id === id)!);
  const alexParent = parents.find((x) => x.id === IDS.alexParent);

  const statusOf = (id: string) => {
    const c = consents[id];
    if (canMatch(db, id)) return { label: 'Enrolled', tone: 'ok' as const };
    if (c.student === 'no' || c.parent === 'no') return { label: 'Opted out', tone: 'off' as const };
    return { label: 'Not decided', tone: 'warn' as const };
  };

  async function finishStaff() {
    if (!mfa) return;
    setBusy(true);
    await signIn(mfa.role, mfa.id);
    setBusy(false);
    setMfa(null);
    router.replace(HOME[mfa.role] as never);
  }

  return (
    <Screen>
      <View style={{ backgroundColor: p.shell, borderRadius: 16, padding: 20, gap: 14 }}>
        <Row gap={14}>
          <Mark size={48} bg={p.gilt} fg={p.giltInk} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }} color={p.shellInk}>
              AttendAI
            </Txt>
            <Txt v="small" color={p.shellMuted}>
              Attendance from one classroom photo
            </Txt>
          </View>
        </Row>
        <Txt v="small" color={p.shellInk}>
          Demo of the full product with a simulated backend. School: <Txt v="small" bold color={p.gilt}>SOŠ Lipová</Txt> (fictional). Data is saved on this device; reset it any time in Demo controls.
        </Txt>
      </View>

      <Section title="Staff · sign in with school account">
        <List>
          {staff.map((s) => (
            <ListRow
              key={s.id}
              left={<Avatar look={s.look} size={36} />}
              title={s.name}
              subtitle={`${ROLE_LABEL[s.role]} · ${s.provider === 'microsoft' ? 'Microsoft' : 'Google'} SSO`}
              onPress={() => setMfa(s)}
            />
          ))}
        </List>
      </Section>

      <Section title="Students and parents · no account, no app">
        <Txt v="tiny" muted>
          Students and parents use links from AttendAI e-mails. Open a mailbox to follow their links.
        </Txt>
        <List>
          {studentPicks.map((s) => {
            const st = statusOf(s.id);
            return (
              <ListRow
                key={s.id}
                left={<Avatar look={s.look} size={36} />}
                title={`${s.first} ${s.last}`}
                subtitle={`Student · ${db.classes.find((c) => c.id === s.classId)?.name} · ${s.parentId ? 'under 18' : '18+'}`}
                right={<Pill label={st.label} tone={st.tone} />}
                onPress={async () => {
                  await signIn('student', s.id);
                  router.replace('/student');
                }}
              />
            );
          })}
          {alexParent ? (
            <ListRow
              title={alexParent.name}
              subtitle="Parent of Alex Kovář (3.B)"
              right={<Pill label="Parent" />}
              onPress={async () => {
                await signIn('parent', alexParent.id);
                router.replace('/parent');
              }}
            />
          ) : null}
        </List>
      </Section>

      <Btn kind="ghost" label="Demo controls (network, clock, reset)" onPress={() => router.push('/demo')} />

      <Modal transparent visible={!!mfa} animationType="fade" onRequestClose={() => setMfa(null)}>
        <Pressable style={{ flex: 1, backgroundColor: p.scrim, justifyContent: 'center', padding: 24 }} onPress={() => setMfa(null)}>
          <Pressable style={{ backgroundColor: p.surface, borderRadius: 16, padding: 20, gap: 12 }}>
            {mfa ? (
              <>
                <View style={{ gap: 2 }}>
                  <Txt v="h2">Approve sign-in</Txt>
                  <Txt v="small" muted>
                    {mfa.provider === 'microsoft' ? 'Microsoft' : 'Google'} · {mfa.email}
                  </Txt>
                </View>
                <Txt v="small">Open your authenticator app and enter this number to approve.</Txt>
                <Txt style={{ ...tabular, fontSize: 44, fontWeight: '700', textAlign: 'center', letterSpacing: 4 }}>47</Txt>
                <Btn kind="primary" label="I approved it in the authenticator" busy={busy} onPress={finishStaff} />
                <Btn kind="ghost" label="Cancel" onPress={() => setMfa(null)} />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
