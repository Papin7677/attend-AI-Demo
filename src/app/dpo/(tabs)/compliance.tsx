import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { Banner, Btn, List, ListRow, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { DPIA_CHECKS, dpiaEvidence, TRUST_PACK } from '@/lib/docs';
import { dateTime } from '@/lib/time';
import { decideDpia, toggleCheck } from '@/server/api';
import { useData } from '@/server/db';
import { mono, usePalette } from '@/theme';

/** Trust pack, DPIA checklist mapped to GDPR and the AI Act, and the decision. */
export default function Compliance() {
  const p = usePalette();
  const d = useData();
  const [busy, setBusy] = useState(false);
  const ev = dpiaEvidence(d);
  const open = DPIA_CHECKS.filter((c) => !d.dpia.checks[c.id]).length;
  const locked = d.dpia.status !== 'draft';

  async function decide(x: 'approved' | 'changes' | 'draft') {
    setBusy(true);
    try {
      await decideDpia(x);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title={`DPIA ${d.dpia.year}`} subtitle="Annual review before the licence renewal">
      {d.dpia.status === 'approved' ? (
        <Banner tone="ok" title="Approved" body={`On ${dateTime(d.dpia.decidedAt!)}. The director can sign the licence and DPA.`} action={<Btn small label="Reopen review" busy={busy} onPress={() => decide('draft')} style={{ alignSelf: 'flex-start' }} />} />
      ) : d.dpia.status === 'changes' ? (
        <Banner tone="bad" title="Changes requested" body="The renewal is on hold until the vendor answers." action={<Btn small label="Reopen review" busy={busy} onPress={() => decide('draft')} style={{ alignSelf: 'flex-start' }} />} />
      ) : (
        <Banner tone="warn" title={`${12 - open} of 12 checks done`} body="Tick each item when you are satisfied with the evidence. Ask the vendor DPO about anything unclear." />
      )}

      <Section title="Trust pack">
        <List>
          {TRUST_PACK.map((doc) => (
            <ListRow key={doc.code} title={doc.title} subtitle={doc.meta} onPress={() => router.push(`/dpo/doc/${doc.code}`)} />
          ))}
          <ListRow title="Ask the vendor's DPO" subtitle={`${d.vendorChat.length} messages`} onPress={() => router.push('/dpo/vendor')} />
        </List>
      </Section>

      <Section title="Checklist">
        <List>
          {DPIA_CHECKS.map((c) => (
            <Row key={c.id} gap={10} style={{ padding: 12, alignItems: 'flex-start' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="small" bold>
                  {c.title}
                </Txt>
                <Txt v="tiny" muted>
                  {ev[c.id]}
                </Txt>
                <Txt v="tiny" color={p.accent} style={mono}>
                  {c.ref}
                </Txt>
              </View>
              <Switch accessibilityLabel={c.title} value={!!d.dpia.checks[c.id]} disabled={locked} onValueChange={() => toggleCheck(c.id)} trackColor={{ true: p.ok, false: p.line }} />
            </Row>
          ))}
        </List>
      </Section>

      {locked ? null : (
        <>
          <Row>
            <Btn kind="primary" label="Approve DPIA" busy={busy} disabled={open > 0} onPress={() => decide('approved')} style={{ flex: 1 }} />
            <Btn kind="danger" label="Request changes" busy={busy} onPress={() => decide('changes')} style={{ flex: 1 }} />
          </Row>
          <Txt v="tiny" muted>
            {open ? `Tick the ${open} open check${open > 1 ? 's' : ''} to approve.` : 'All checks done.'} The decision is logged and the director is notified.
          </Txt>
        </>
      )}
      <Pill label="The school stays the data controller" tone="acc" />
    </Screen>
  );
}
