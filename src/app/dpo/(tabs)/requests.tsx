import { useState } from 'react';

import { Btn, Card, Chips, Empty, Field, List, ListRow, Pill, Screen, Section, Txt } from '@/components/ui';
import { exportFile } from '@/lib/export';
import { dateTime, duration } from '@/lib/time';
import { fulfilDsr, logDsr } from '@/server/api';
import { useData, useNow } from '@/server/db';
import type { Dsr } from '@/server/types';

const TYPES: { value: Dsr['type']; label: string }[] = [
  { value: 'access', label: 'Access' },
  { value: 'export', label: 'Export' },
  { value: 'delete', label: 'Delete' },
  { value: 'object', label: 'Object' },
];

/** Data subject requests: access, export, delete, objection. One-click fulfilment within the one-month deadline. */
export default function Requests() {
  const d = useData();
  const t = useNow(15_000);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string | null>(null);
  const [type, setType] = useState<Dsr['type']>('access');
  const open = d.dsr.filter((r) => r.status === 'open').sort((a, b) => a.dueAt - b.dueAt);
  const done = d.dsr.filter((r) => r.status === 'done');
  const matches = q.length >= 2 ? d.students.filter((s) => `${s.first} ${s.last}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : [];

  async function fulfil(r: Dsr) {
    setBusy(r.id);
    try {
      const res = await fulfilDsr(r.id);
      if (res.file) await exportFile(res.file.name, res.file.content, 'application/json');
      setMsg(r.type === 'delete' || r.type === 'object' ? 'Done: template deleted and biometric processing stopped. The requester was e-mailed.' : 'Done: the data export was generated and sent to the requester.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed');
    }
    setBusy('');
  }

  return (
    <Screen title="Data requests" subtitle="GDPR rights · one month to answer">
      {msg ? <Card tone="acc"><Txt v="small">{msg}</Txt></Card> : null}
      <Section title={`Open (${open.length})`}>
        {open.length ? (
          <List>
            {open.map((r) => {
              const left = r.dueAt - t;
              return (
                <ListRow
                  key={r.id}
                  title={`${TYPES.find((x) => x.value === r.type)?.label}: ${r.requester}`}
                  subtitle={`${r.detail} · received ${dateTime(r.receivedAt)} · ${left > 0 ? `due in ${duration(left)}` : 'OVERDUE'}`}
                  right={<Btn small kind="primary" busy={busy === r.id} label={r.type === 'delete' || r.type === 'object' ? 'Apply' : 'Export & send'} onPress={() => fulfil(r)} />}
                />
              );
            })}
          </List>
        ) : (
          <Empty title="No open requests" />
        )}
      </Section>

      <Section title="Log a request received by e-mail or letter">
        <Card>
          <Field label="Student" value={q} onChangeText={(x) => { setQ(x); setPick(null); }} placeholder="Type a name" />
          {matches.length && !pick ? (
            <List>
              {matches.map((s) => (
                <ListRow key={s.id} title={`${s.first} ${s.last}`} subtitle={d.classes.find((c) => c.id === s.classId)?.name} onPress={() => { setPick(s.id); setQ(`${s.first} ${s.last}`); }} />
              ))}
            </List>
          ) : null}
          <Chips value={type} onChange={setType} options={TYPES} />
          <Btn
            disabled={!pick}
            label="Add to queue"
            onPress={async () => {
              const s = d.students.find((x) => x.id === pick)!;
              await logDsr(s.id, type, `${s.first} ${s.last[0]}. or parent`, `${TYPES.find((x) => x.value === type)?.label} request`);
              setQ('');
              setPick(null);
              setMsg('Request logged. Deadline: one month.');
            }}
          />
        </Card>
      </Section>

      <Section title={`Done (${done.length})`}>
        <List>
          {done.map((r) => (
            <ListRow key={r.id} title={`${TYPES.find((x) => x.value === r.type)?.label}: ${r.requester}`} subtitle={`${r.detail} · done ${dateTime(r.doneAt!)}`} right={<Pill label="Done" tone="ok" />} />
          ))}
        </List>
      </Section>
      <Txt v="tiny" muted>
        Students and parents can also ask for deletion from their My data page; those requests appear here.
      </Txt>
    </Screen>
  );
}
