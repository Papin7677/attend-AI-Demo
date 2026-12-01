import { router } from 'expo-router';
import { Switch, View } from 'react-native';

import { Banner, Btn, Card, Grid, Kpi, List, ListRow, Pill, Row, Screen, Section, Txt, pct } from '@/components/ui';
import { DAY, dateTime, duration } from '@/lib/time';
import { setProcessingPaused } from '@/server/api';
import { useData, useNow } from '@/server/db';
import { consentStats, liveAccuracy } from '@/server/selectors';
import { usePalette } from '@/theme';

export default function DpoOverview() {
  const p = usePalette();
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
          body={`${duration(Math.max(0, i.openedAt + 72 * 3600_000 - t))} left to notify ÚOOÚ (GDPR Art. 33).`}
          action={<Btn small label="Open incident" onPress={() => router.push(`/dpo/incident/${i.id}`)} style={{ alignSelf: 'flex-start' }} />}
        />
      ))}
      <Card tone={d.dpia.processingPaused ? 'bad' : 'ok'}>
        <Row>
          <View style={{ flex: 1 }}>
            <Txt bold>{d.dpia.processingPaused ? 'Face matching is paused' : 'Face matching is active'}</Txt>
            <Txt v="small">{d.dpia.processingPaused ? 'Teachers mark by hand. No faces are processed.' : 'You can pause it for the whole school at any time.'}</Txt>
          </View>
          <Switch value={!d.dpia.processingPaused} onValueChange={(v) => setProcessingPaused(!v)} trackColor={{ true: p.ok, false: p.line }} />
        </Row>
      </Card>
      <Grid>
        <Kpi value={pct(c.enrolled / Math.max(1, c.total))} label={`enrolled (${c.enrolled} of ${c.total})`} />
        <Kpi value={c.optedOut + c.withdrawn} label="opted out or withdrew" />
        <Kpi value={0} label="class photos stored now" tone="ok" />
        <Kpi value={Object.keys(d.templates).length} label={`templates stored · ${scheduled} scheduled for deletion`} />
        <Kpi value={deletions30} label="templates deleted, 30 days" />
        <Kpi value={pct(acc.rate, 1)} label="correct matches before review" tone={acc.rate >= 0.98 ? 'ok' : 'warn'} />
      </Grid>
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
