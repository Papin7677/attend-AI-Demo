import { router } from 'expo-router';
import { useState } from 'react';

import { exportFile } from '@/lib/export';
import { dateTime, duration } from '@/lib/time';
import { exportPersonalData, logDsr, logExport, withdrawConsent } from '@/server/api';
import { useData, useNow } from '@/server/db';
import { canMatch } from '@/server/matching';

import { Banner, Btn, Card, List, ListRow, Pill, Row, Screen, Section, Txt } from './ui';

/** What is stored about a student and their GDPR rights: withdraw, download, request. Used by students and parents. */
export function PrivacyScreen({ studentId, who, back }: { studentId: string; who: 'student' | 'parent'; back?: boolean }) {
  const d = useData();
  const t = useNow(15_000);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const st = d.students.find((s) => s.id === studentId);
  if (!st) return <Screen title="Privacy" back={back} />;
  const c = d.consents[st.id];
  const tpl = d.templates[st.id];
  const enrolled = canMatch(d, st.id);
  const name = who === 'student' ? 'you' : st.first;

  return (
    <Screen title={who === 'student' ? 'My data' : `${st.first}'s data`} subtitle={`${d.school.name} is the data controller`} back={back}>
      <Section title="Consent">
        <List>
          <ListRow title="Student" right={<Pill label={c.student === 'yes' ? 'Yes' : c.student === 'no' ? 'No' : 'Not decided'} tone={c.student === 'yes' ? 'ok' : c.student === 'no' ? 'off' : 'warn'} />} />
          <ListRow title="Parent" right={<Pill label={c.parent === 'not-needed' ? 'Not needed (18+)' : c.parent === 'yes' ? 'Yes' : c.parent === 'no' ? 'No' : 'Not decided'} tone={c.parent === 'yes' || c.parent === 'not-needed' ? 'ok' : c.parent === 'no' ? 'off' : 'warn'} />} />
        </List>
        <Btn small label="Change answer" onPress={() => router.push(`/consent?student=${st.id}&as=${who}`)} style={{ alignSelf: 'flex-start' }} />
      </Section>

      <Section title="What is stored">
        <List>
          <ListRow
            title="Face template"
            subtitle={tpl ? (tpl.deleteAt ? `Scheduled for deletion in ${duration(tpl.deleteAt - t)} (${tpl.deleteReason})` : `128 encrypted numbers since ${dateTime(tpl.createdAt)} · fingerprint ${tpl.fingerprint}`) : 'None'}
            right={<Pill label={tpl ? (tpl.deleteAt ? 'Deleting' : 'Stored') : 'None'} tone={tpl ? (tpl.deleteAt ? 'warn' : 'ok') : 'off'} />}
          />
          <ListRow title="Selfie and class photos" subtitle="Never kept. Deleted right after matching." right={<Pill label="0 stored" tone="ok" />} />
          <ListRow title="Attendance records" subtitle="Kept by the school under its own rules, like the class book." />
        </List>
      </Section>

      {enrolled && !confirm ? <Btn kind="danger" label="Withdraw consent" onPress={() => setConfirm(true)} /> : null}
      {confirm ? (
        <Banner
          tone="bad"
          title="Withdraw consent?"
          body={`The face template is deleted within 24 hours. From the next lesson ${name === 'you' ? 'you are' : st.first + ' is'} marked by the teacher by hand. Nothing else changes.`}
          action={
            <Row>
              <Btn
                small
                kind="danger"
                busy={busy}
                label="Withdraw"
                onPress={async () => {
                  setBusy(true);
                  try {
                    await withdrawConsent(st.id, who);
                    setMsg('Withdrawal received. A confirmation e-mail is in the inbox.');
                  } catch (e) {
                    setMsg(e instanceof Error ? e.message : 'Failed');
                  }
                  setBusy(false);
                  setConfirm(false);
                }}
              />
              <Btn small label="Keep" onPress={() => setConfirm(false)} />
            </Row>
          }
        />
      ) : null}

      <Section title="Your rights (GDPR)">
        <Card>
          <Btn
            label="Download my data now"
            onPress={async () => {
              await exportFile(`attendai-${st.first.toLowerCase()}.json`, exportPersonalData(d, st.id), 'application/json');
              logExport(`personal data of ${st.first} ${st.last} (self-service)`);
            }}
          />
          <Btn
            label="Ask the school to delete my data"
            onPress={async () => {
              await logDsr(st.id, 'delete', who === 'student' ? `${st.first} ${st.last[0]}. (student)` : `Parent of ${st.first} ${st.last[0]}.`, 'Delete face data and stop biometric processing');
              setMsg('Request sent to the school DPO. They must answer within one month.');
            }}
          />
          <Txt v="tiny" muted>
            Questions: the school DPO, {d.staff.find((s) => s.role === 'dpo')?.email}.
          </Txt>
        </Card>
      </Section>
      {msg ? <Card tone="acc"><Txt v="small">{msg}</Txt></Card> : null}
    </Screen>
  );
}
