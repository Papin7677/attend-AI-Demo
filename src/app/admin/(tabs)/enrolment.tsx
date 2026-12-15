import { useState } from 'react';

import { Bar, Btn, Card, Figures, Figure, List, ListRow, Screen, Section, Txt, pct } from '@/components/ui';
import { dateTime } from '@/lib/time';
import { sendInvitations } from '@/server/api';
import { useData } from '@/server/db';
import { consentStats } from '@/server/selectors';
import { usePalette } from '@/theme';

/** Consent campaign: invitations by e-mail (Amazon SES), progress per class. */
export default function Enrolment() {
  const p = usePalette();
  const d = useData();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const all = consentStats(d);
  const invites = d.outbox.filter((m) => m.action?.href.startsWith('/consent')).length;
  const lastInvite = d.audit.find((a) => a.action.startsWith('Sent') && a.category === 'consent');
  return (
    <Screen title="Enrolment" subtitle="Consent and face enrolment">
      <Figures>
        <Figure value={pct(all.enrolled / Math.max(1, all.total))} label={`Enrolled (${all.enrolled} of ${all.total})`} tone="ok" />
        <Figure value={all.awaitingEnrol} label="Said yes, not enrolled yet" />
        <Figure value={all.pending} label="Undecided" tone="warn" />
        <Figure value={all.optedOut + all.withdrawn} label="Opted out or withdrew" />
      </Figures>
      <Bar parts={[{ value: all.enrolled, color: p.accent }, { value: all.awaitingEnrol, color: p.accentMid }, { value: all.pending, color: p.warn }, { value: all.optedOut + all.withdrawn, color: p.off }]} />
      <Btn
        kind="primary"
        busy={busy}
        label="Remind everyone who has not answered"
        onPress={async () => {
          setBusy(true);
          try {
            const n = await sendInvitations('all');
            setMsg(n ? `Sent ${n} e-mails to students and parents.` : 'Everyone has answered.');
          } catch (e) {
            setMsg(e instanceof Error ? e.message : 'Failed');
          }
          setBusy(false);
        }}
      />
      {msg ? <Card tone="acc"><Txt v="small">{msg}</Txt></Card> : null}
      <Txt v="tiny" muted>
        {invites} invitation e-mails sent so far{lastInvite ? `, last batch ${dateTime(lastInvite.at)}` : ''}. Students and parents get separate links; no account or app is needed. The school is never shown who refused.
      </Txt>
      <Section title="By class">
        <List>
          {d.classes.map((c) => {
            const s = consentStats(d, c.id);
            return <ListRow key={c.id} title={`${c.name}: ${s.enrolled}/${s.total} enrolled`} subtitle={`${s.pending} undecided · ${s.awaitingEnrol} to enrol · ${s.optedOut + s.withdrawn} marked by hand`} />;
          })}
        </List>
      </Section>
      <Section title="Enrolment day">
        <Card>
          <Txt v="small">Premium includes an enrolment day at the school: AttendAI staff help students do the 60-second selfie in class, and teachers get a 20-minute training.</Txt>
        </Card>
      </Section>
    </Screen>
  );
}
