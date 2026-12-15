import { useState } from 'react';

import { Bar, Btn, Card, Figures, Figure, List, ListRow, Pill, Row, Screen, Section, Txt, pct } from '@/components/ui';
import { DAY, at, dateTime } from '@/lib/time';
import { inviteToEnrolmentDay, SELFIE_TRIES, sendInvitations, setEnrolmentDay } from '@/server/api';
import { now, useData } from '@/server/db';
import { canMatch } from '@/server/matching';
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
  // Students who failed the selfie check 3 times and are still not enrolled.
  const needsHelp = d.students.filter((s) => s.status === 'active' && !canMatch(d, s.id) && (d.enrolAttempts[s.id]?.failed ?? 0) >= SELFIE_TRIES);
  /** The next school day (Mon–Fri) at least `days` ahead, at 08:00. */
  const nextSchoolDay = (days: number) => {
    let t = now() + days * DAY;
    while ([0, 6].includes(new Date(t).getDay())) t += DAY;
    return at(t, '08:00');
  };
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
      <Section title={`Needs help (${needsHelp.length})`}>
        <List>
          {needsHelp.length ? (
            needsHelp.map((s) => {
              const a = d.enrolAttempts[s.id];
              return (
                <ListRow
                  key={s.id}
                  title={`${s.first} ${s.last} · ${d.classes.find((c) => c.id === s.classId)!.name}`}
                  subtitle={`${a.failed} failed selfie tries · ${a.choice === 'school' ? 'coming to the enrolment day' : a.choice === 'device' ? 'trying another device' : a.choice === 'skip' ? 'skipped for now' : 'no choice yet'}`}
                  right={
                    a.invitedAt ? (
                      <Pill label="Invited" tone="ok" />
                    ) : (
                      <Btn
                        small
                        label="Invite"
                        onPress={async () => {
                          await inviteToEnrolmentDay(s.id);
                          setMsg(`Invited ${s.first} to the enrolment day.`);
                        }}
                      />
                    )
                  }
                />
              );
            })
          ) : (
            <ListRow title="Nobody is stuck" subtitle={`Students who fail the selfie check ${SELFIE_TRIES} times appear here. They are marked by hand until they enrol.`} />
          )}
        </List>
      </Section>
      <Section title="Enrolment day">
        <Card>
          <Txt v="small">{d.school.enrolmentDay ? `Next enrolment day: ${dateTime(d.school.enrolmentDay)}. Students who can't enrol on their own see this date.` : 'No enrolment day set. Students who can\'t enrol on their own are told to ask their class teacher.'}</Txt>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Btn small label="Set: next school day" onPress={() => setEnrolmentDay(nextSchoolDay(1))} />
            <Btn small label="Set: in a week" onPress={() => setEnrolmentDay(nextSchoolDay(7))} />
          </Row>
          <Txt v="tiny" muted>Premium includes an enrolment day at the school: AttendAI staff help students do the 60-second selfie in class, and teachers get a 20-minute training.</Txt>
        </Card>
      </Section>
    </Screen>
  );
}
