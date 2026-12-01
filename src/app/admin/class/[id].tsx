import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Avatar } from '@/components/people';
import { Btn, Card, Field, List, ListRow, Pill, Screen, Section, Txt } from '@/components/ui';
import { age } from '@/lib/time';
import { importCsv, sendInvitations } from '@/server/api';
import { useData, useNow } from '@/server/db';
import { canMatch, rosterOf } from '@/server/matching';

const SAMPLE = 'first,last,birth,email\nEma,Křížová,2010-05-12,ema.k@student.sos-lipova.cz\nVít,Kopecký,2010-11-03,vit.k@student.sos-lipova.cz';

/** Roster of one class with enrolment status, CSV import and invitations. */
export default function AdminClass() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useData();
  const t = useNow();
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState<'' | 'import' | 'invite'>('');
  const [msg, setMsg] = useState('');
  const cls = d.classes.find((c) => c.id === id);
  if (!cls) return <Screen title="Class not found" back />;
  const roster = rosterOf(d, cls.id).sort((a, b) => a.last.localeCompare(b.last));

  const status = (sid: string) => {
    const c = d.consents[sid];
    if (canMatch(d, sid)) return { label: 'Enrolled', tone: 'ok' as const };
    if (c.student === 'no' || c.parent === 'no') return { label: 'By hand', tone: 'off' as const };
    if (c.student === 'yes' && (c.parent === 'yes' || c.parent === 'not-needed')) return { label: 'To enrol', tone: 'acc' as const };
    return { label: c.student === 'pending' ? 'Undecided' : 'Waiting for parent', tone: 'warn' as const };
  };

  return (
    <Screen title={`Class ${cls.name}`} subtitle={`${roster.length} students`} back>
      <Btn
        kind="primary"
        busy={busy === 'invite'}
        label="Send invitations to undecided students and parents"
        onPress={async () => {
          setBusy('invite');
          try {
            const n = await sendInvitations(cls.id);
            setMsg(n ? `Sent ${n} e-mail${n > 1 ? 's' : ''}.` : 'Everyone has already answered.');
          } catch (e) {
            setMsg(e instanceof Error ? e.message : 'Failed');
          }
          setBusy('');
        }}
      />
      {msg ? <Card tone="acc"><Txt v="small">{msg}</Txt></Card> : null}
      <Section title="Roster">
        <List>
          {roster.map((s) => {
            const st = status(s.id);
            return <ListRow key={s.id} left={<Avatar look={s.look} size={32} />} title={`${s.last} ${s.first}`} subtitle={`${age(s.birth, t)} years · ${s.email}`} right={<Pill label={st.label} tone={st.tone} />} />;
          })}
        </List>
      </Section>
      <Section title="Import students from CSV">
        <Card>
          <Field label="CSV: first, last, birth date, e-mail" value={csv} onChangeText={setCsv} multiline numberOfLines={4} placeholder={SAMPLE} style={{ minHeight: 90, textAlignVertical: 'top', fontFamily: 'monospace', fontSize: 12 }} />
          <Btn small label="Use the sample rows" onPress={() => setCsv(SAMPLE)} style={{ alignSelf: 'flex-start' }} />
          <Btn
            busy={busy === 'import'}
            disabled={!csv.trim()}
            label="Import"
            onPress={async () => {
              setBusy('import');
              try {
                const r = await importCsv(cls.id, csv);
                setMsg(`Imported ${r.added} student${r.added === 1 ? '' : 's'}${r.skipped ? `, skipped ${r.skipped} invalid row${r.skipped === 1 ? '' : 's'}` : ''}. Send invitations so they can decide.`);
                setCsv('');
              } catch (e) {
                setMsg(e instanceof Error ? e.message : 'Import failed');
              }
              setBusy('');
            }}
          />
        </Card>
      </Section>
    </Screen>
  );
}
