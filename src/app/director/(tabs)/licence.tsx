import { useState } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/icons';
import { Banner, Btn, Card, List, ListRow, Pill, Row, Screen, Section, Segmented, Txt } from '@/components/ui';
import { czk, licenceCost, MINIMUM, PRICE, ROLLCALL_COST_PER_STUDENT, SMALL_CONTRACT_LIMIT } from '@/lib/pricing';
import { dateTime } from '@/lib/time';
import { setRenewalPlan, signRenewal } from '@/server/api';
import { useData } from '@/server/db';
import type { Plan } from '@/server/types';
import { tabular, usePalette } from '@/theme';

/** Licence, renewal (needs the DPO's DPIA approval), price and invoices. */
export default function Licence() {
  const p = usePalette();
  const d = useData();
  const [busy, setBusy] = useState(false);
  const students = d.students.filter((s) => s.status === 'active').length;
  const r = d.licence.renewal;
  const plan: Plan = r?.plan ?? d.licence.plan;
  const cost = licenceCost(plan, students);
  const rollcall = students * ROLLCALL_COST_PER_STUDENT;
  const canSign = d.dpia.status === 'approved';

  return (
    <Screen title="Licence" subtitle={d.school.name}>
      <Section title="Current licence">
        <Card>
        <Txt v="h3">
          {d.licence.plan === 'premium' ? 'Premium' : 'Standard'} · {d.licence.current.year}
          {d.licence.current.pilot ? ' · free pilot' : ''}
        </Txt>
        <Txt v="small" muted>
          Signed {dateTime(d.licence.current.signedAt)} with the DPA. The school is the controller, AttendAI the processor.
        </Txt>
        </Card>
      </Section>

      {r ? (
        <Section title={`Renewal for ${r.year}`}>
          <Card>
            <Segmented
              value={plan}
              onChange={(v) => setRenewalPlan(v)}
              options={[
                { value: 'standard', label: `Standard · ${PRICE.standard} CZK` },
                { value: 'premium', label: `Premium · ${PRICE.premium} CZK` },
              ]}
            />
            <Txt v="tiny" muted>
              {plan === 'premium'
                ? `Live API sync with ${d.school.sis}, Škola OnLine, Edookit, IS/STAG and Moodle · absence analytics and parent notifications · enrolment day at the school.`
                : 'Photo or video attendance, teacher review, manual fallback, consent management, DPIA template, CSV export, online training.'}
            </Txt>
            <Txt style={{ ...tabular, fontSize: 30, fontWeight: '600' }}>{czk(cost)}</Txt>
            <Txt v="small" muted>
              Per school year, without VAT. {students * PRICE[plan] < MINIMUM ? `Minimum of ${czk(MINIMUM)} applies` : `${PRICE[plan]} CZK × ${students} students on rosters`} · invoiced in September, bank transfer
            </Txt>
            <Compare label="Roll-call today (teacher time)" value={rollcall} max={Math.max(rollcall, cost)} color={p.offSoft} />
            <Compare label="AttendAI licence" value={cost} max={Math.max(rollcall, cost)} color={p.accentSoft} />
            <Row gap={6} style={{ alignItems: 'flex-start' }}>
              <Icon name={cost < SMALL_CONTRACT_LIMIT ? 'check' : 'alert'} color={cost < SMALL_CONTRACT_LIMIT ? p.ok : p.warn} size={16} weight={2.4} />
              <Txt v="small" color={cost < SMALL_CONTRACT_LIMIT ? p.ok : p.warn} bold style={{ flex: 1 }}>
                {cost < SMALL_CONTRACT_LIMIT ? 'Below the 3 000 000 CZK small-contract limit: no tender needed' : 'Above the 3 000 000 CZK small-contract limit: a public tender is needed'}
              </Txt>
            </Row>
          </Card>
          {r.signedAt ? (
            <Banner tone="ok" title={`Signed ${dateTime(r.signedAt)}`} body={`The ${r.plan} plan is active. The invoice is below.`} />
          ) : canSign ? (
            <Banner
              tone="ok"
              title="The DPO approved the DPIA"
              body="You can sign the licence and the data processing agreement."
              action={
                <Btn
                  kind="primary"
                  busy={busy}
                  label="Sign licence and DPA"
                  onPress={async () => {
                    setBusy(true);
                    try {
                      await signRenewal();
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              }
            />
          ) : (
            <Banner tone="warn" title={d.dpia.status === 'changes' ? 'On hold: the DPO requested changes' : 'Waiting for the DPO'} body={`Signing unlocks when the DPO approves the DPIA for ${d.dpia.year}. You can show the approved DPIA to the founder (region).`} />
          )}
        </Section>
      ) : null}

      <Section title="Invoices">
        <List>
          {d.invoices.map((i) => (
            <ListRow key={i.id} title={`${i.year} · ${i.plan === 'premium' ? 'Premium' : 'Standard'}${i.status === 'waived' ? ' pilot' : ''}`} subtitle={`${i.students} students · issued ${dateTime(i.issuedAt)} · bank transfer`} right={<Row gap={6}><Txt v="small" bold>{czk(i.amount)}</Txt><Pill label={i.status === 'waived' ? 'Free' : i.status === 'paid' ? 'Paid' : 'Issued'} tone={i.status === 'issued' ? 'warn' : 'ok'} /></Row>} />
          ))}
        </List>
      </Section>
    </Screen>
  );
}

function Compare({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const p = usePalette();
  return (
    <View style={{ gap: 3 }}>
      <Txt v="tiny" muted>
        {label}
      </Txt>
      <View style={{ height: 24, backgroundColor: p.surface2, borderRadius: 6, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(value / max) * 100}%`, backgroundColor: color, borderRadius: 6 }} />
        <Txt v="small" bold style={{ ...tabular, marginLeft: 8 }}>
          {czk(value)}
        </Txt>
      </View>
    </View>
  );
}
