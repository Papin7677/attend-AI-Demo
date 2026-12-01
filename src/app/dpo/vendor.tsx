import { useState } from 'react';
import { View } from 'react-native';

import { Btn, Chips, Field, Screen, Txt } from '@/components/ui';
import { dateTime } from '@/lib/time';
import { askVendor } from '@/server/api';
import { useData } from '@/server/db';
import { usePalette } from '@/theme';

const QUICK = [
  'How do students who say no get marked?',
  'Which groups have worse error rates?',
  'Where is the data stored?',
  'How fast are templates deleted?',
  'How do you meet the AI Act?',
];

/** Questions to AttendAI's external DPO about the DPIA. */
export default function Vendor() {
  const p = usePalette();
  const d = useData();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  async function send(q: string) {
    if (!q.trim()) return;
    setBusy(true);
    setText('');
    await askVendor(q.trim());
    setBusy(false);
  }
  return (
    <Screen
      title="Vendor DPO"
      subtitle="AttendAI external data protection officer"
      back
      footer={
        <>
          <Chips value={'' as string} onChange={(q) => void send(q)} options={QUICK.map((q) => ({ value: q, label: q }))} />
          <Field label="Your question" value={text} onChangeText={setText} placeholder="Ask about retention, consent, the AI Act…" />
          <Btn kind="primary" label="Send" busy={busy} disabled={!text.trim()} onPress={() => send(text)} />
        </>
      }>
      {d.vendorChat.map((m) => (
        <View key={m.id} style={{ alignSelf: m.from === 'dpo' ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: m.from === 'dpo' ? p.accent : p.surface, borderWidth: m.from === 'dpo' ? 0 : 1, borderColor: p.line, borderRadius: 14, padding: 10, gap: 4 }}>
          <Txt v="small" color={m.from === 'dpo' ? p.accentInk : p.ink}>
            {m.text}
          </Txt>
          <Txt v="tiny" color={m.from === 'dpo' ? p.accentInk : p.muted}>
            {m.from === 'dpo' ? 'You' : 'AttendAI DPO'} · {dateTime(m.at)}
          </Txt>
        </View>
      ))}
      {busy ? <Txt v="tiny" muted>AttendAI DPO is typing…</Txt> : null}
    </Screen>
  );
}
