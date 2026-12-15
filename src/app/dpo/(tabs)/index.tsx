import { router } from 'expo-router';
import { View } from 'react-native';

import { Banner, Btn, Card, Figures, Figure, List, ListRow, Pill, Row, Screen, Section, Txt, pct, Toggle } from '@/components/ui';
import { DAY, dateTime, duration } from '@/lib/time';
import { setProcessingPaused } from '@/server/api';
import { useData, useNow } from '@/server/db';
import { consentStats, liveAccuracy } from '@/server/selectors';

export default function DpoOverview() {
  const d = useData();
  const t = useNow(1000);
  const c = consentStats(d);
  const acc = liveAccuracy(d, t - 30 * DAY);
  const openInc = d.incidents.filter((i) => i.status === 'open');
  const deletions30 = d.deletions.filter((x) => x.at >= t - 30 * DAY).length;
  const scheduled = Object.values(d.templates).filter((x) => x.deleteAt).length;
  const overdue = d.dsr.filter((r) => r.status === 'open' && r.dueAt < t).length;
  return (
    <Screen title="Data protection" subtitle={`${d.school.name} · admin console`} right={<Btn small kind="ghost" label="Demo" onPress={() => router.push('/demo')} />}>
      {openInc.map((i) => (
        <Banner
          key={i.id}
          tone="bad"
          title={i.title}
          body={i.openedAt + 72 * 3600_000 > t ? `${duration(i.openedAt + 72 * 3600_000 - t)} left to notify ÚOOÚ (GDPR Art. 33).` : `The 72 hours have passed. Notify ÚOOÚ now and give the reason for the delay.`}
          action={<Btn small label="Open incident" onPress={() => router.push(`/dpo/incident/${i.id}`)} style={{ alignSelf: 'flex-start' }} />}
        />
      ))}
      <Card tone={d.dpia.processingPaused ? 'bad' : 'ok'}>
        <Row>
          <View style={{ flex: 1 }}>
            <Txt bold>{d.dpia.processingPaused ? 'Face matching is paused' : 'Face matching is active'}</Txt>
            <Txt v="small">{d.dpia.processingPaused ? 'Teachers mark by hand. No faces are processed.' : 'You can pause it for the whole school at any time.'}</Txt>
          </View>
          <Toggle value={!d.dpia.processingPaused} onValueChange={(v) => setProcessingPaused(!v)} />
        </Row>
      </Card>
      <Figures>
        <Figure value={pct(c.enrolled / Math.max(1, c.total))} label={`Enrolled (${c.enrolled} of ${c.total})`} />
        <Figure value={c.optedOut + c.withdrawn} label="Opted out or withdrew" />
        <Figure value={0} label="Class photos stored now" tone="ok" />
        <Figure value={Object.keys(d.templates).length} label={`Templates stored · ${scheduled} scheduled for deletion`} />
        <Figure value={deletions30} label="Templates deleted in the last 30 days" />
        <Figure value={pct(acc.rate, 1)} label="Correct matches before review" tone={acc.rate >= 0.98 ? 'ok' : 'bad'} />
      </Figures>
      <Section title="Needs attention">
        <List>
          <ListRow title={`DPIA ${d.dpia.year}`} subtitle={d.dpia.status === 'approved' ? `Approved ${dateTime(d.dpia.decidedAt!)}` : d.dpia.status === 'changes' ? 'Changes requested from the vendor' : `${Object.values(d.dpia.checks).filter((x) => !x).length} checks open`} right={<Pill label={d.dpia.status === 'approved' ? 'Approved' : d.dpia.status === 'changes' ? 'On hold' : 'In review'} tone={d.dpia.status === 'approved' ? 'ok' : 'warn'} />} onPress={() => router.push('/dpo/compliance')} />
          <ListRow title="Data subject requests" subtitle={`${d.dsr.filter((r) => r.status === 'open').length} open${overdue ? `, ${overdue} overdue` : ''} · one-month deadline`} onPress={() => router.push('/dpo/requests')} />
          <ListRow title="Incidents" subtitle={openInc.length ? `${openInc.length} open` : `None open · ${d.incidents.length} in total`} onPress={() => router.push(openInc[0] ? `/dpo/incident/${openInc[0].id}` : '/dpo/audit')} />
        </List>
      </Section>
      <Txt v="tiny" muted>
        Signed in with SSO + MFA. Every view and change in this console is in the audit log.
      </Txt>
    </Screen>
  );
}
