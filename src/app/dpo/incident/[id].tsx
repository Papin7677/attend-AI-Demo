import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/icons';
import { Banner, Btn, Card, Field, List, ListRow, Pill, Row, Screen, Section, Segmented, Txt } from '@/components/ui';
import { exportFile } from '@/lib/export';
import { HOUR, dateTime, duration } from '@/lib/time';
import { completeIncidentStep, incidentNotice, pauseForIncident, sendIncidentNotice, setDelayReason, setIncidentStatus } from '@/server/api';
import { useData, useNow } from '@/server/db';
import type { Lang } from '@/server/types';
import { tabular, usePalette } from '@/theme';

/** Incident with the GDPR Art. 33 72-hour clock, containment checklist, Art. 34 notice, timeline and breach report. */
export default function Incident() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePalette();
  const d = useData();
  const t = useNow(1000);
  const [lang, setLang] = useState<Lang>('cs');
  const [busy, setBusy] = useState(false);
  const i = d.incidents.find((x) => x.id === id);
  if (!i) return <Screen title="Incident not found" back />;
  const deadline = i.openedAt + 72 * HOUR;
  const leftMs = deadline - t;
  const overdue = leftMs <= 0;
  const urgent = leftMs <= 24 * HOUR;
  const left = Math.max(0, leftMs) / 1000;
  const hh = String(Math.floor(left / 3600)).padStart(2, '0');
  const mm = String(Math.floor((left % 3600) / 60)).padStart(2, '0');
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  const open = i.status === 'open';
  const lateNotify = open && overdue;
  const locked = i.lockedStaffId ? d.staff.find((s) => s.id === i.lockedStaffId) : undefined;
  const affected = d.students.filter((s) => (i.affectedIds ?? []).includes(s.id));
  const recipients = affected.length + affected.filter((s) => s.parentId).length;
  const notice = incidentNotice(i, d, lang);

  const report = `PERSONAL DATA BREACH NOTIFICATION (GDPR Art. 33)
Controller: ${d.school.name}
Processor: AttendAI
Detected: ${dateTime(i.openedAt)}

What happened: ${i.what}
Data and people affected: ${i.data}
Measures taken:
${i.steps.map((s) => `- ${s.label}: ${s.doneAt ? `done ${dateTime(s.doneAt)} by ${s.by}` : 'open'}`).join('\n')}
Likely consequences: ${i.highRisk ? 'high: biometric data (encrypted). The people affected are informed (Art. 34).' : 'low: attendance records only, no special category data accessed.'}${i.delayReason ? `\nReason for notifying after 72 hours: ${i.delayReason}` : ''}
Contact: ${d.staff.find((s) => s.role === 'dpo')?.name}, ${d.staff.find((s) => s.role === 'dpo')?.email}`;

  const timeline = [...i.timeline].sort((a, b) => b.at - a.at);
  const timelineText = [`Incident timeline: ${i.title}`, ...[...i.timeline].sort((a, b) => a.at - b.at).map((e) => `${dateTime(e.at)}  ${e.text}`)].join('\n');

  return (
    <Screen
      title="Incident"
      subtitle={i.title}
      back
      footer={
        <>
          <Btn label="Download breach report" onPress={() => exportFile(`breach-report-${i.id}.txt`, report, 'text/plain')} />
          {open ? <Btn kind="primary" disabled={lateNotify && !i.delayReason?.trim()} label={lateNotify && !i.delayReason?.trim() ? 'Give the reason for the delay first' : 'Mark ÚOOÚ notified'} onPress={() => setIncidentStatus(i.id, 'notified')} /> : null}
          {i.status === 'notified' ? <Btn label="Close incident" onPress={() => setIncidentStatus(i.id, 'closed')} /> : null}
        </>
      }>
      <Card tone={!open ? 'ok' : urgent ? 'bad' : 'warn'} style={{ alignItems: 'center' }}>
        <Pill label={open ? (i.highRisk ? 'Open · high risk' : 'Open') : i.status === 'notified' ? `Authority notified ${dateTime(i.notifiedAt!)}` : 'Closed'} tone={!open ? 'ok' : urgent ? 'bad' : 'warn'} />
        {open ? (
          overdue ? (
            <>
              <Txt v="small">The 72 hours have passed</Txt>
              <Txt style={{ ...tabular, fontSize: 28, fontWeight: '600' }} color={p.bad}>
                Overdue by {duration(-leftMs)}
              </Txt>
            </>
          ) : (
            <>
              <Txt v="small">Time left to notify the authority</Txt>
              <Txt style={{ ...tabular, fontSize: 34, fontWeight: '600' }} color={urgent ? p.bad : p.warn}>
                {hh}:{mm}:{ss}
              </Txt>
              <Txt v="tiny" muted>
                Deadline {dateTime(deadline)} · warnings by e-mail at 24 h and 6 h left
              </Txt>
            </>
          )
        ) : null}
      </Card>

      {lateNotify ? (
        <Field label="Reason for notifying after 72 hours (required in the report)" value={i.delayReason ?? ''} onChangeText={(v) => setDelayReason(i.id, v)} placeholder="For example: the facts were confirmed only on…" multiline />
      ) : null}

      <Section title="What happened">
        <Card>
          <Txt v="small">{i.what}</Txt>
          <Txt v="small" muted>
            {i.data}
          </Txt>
        </Card>
      </Section>

      <Section title={`Containment · ${i.steps.filter((s) => s.doneAt).length} of ${i.steps.length} done`}>
        <List>
          {i.steps.map((s) => {
            const right = s.doneAt ? undefined : s.id === 'pause' ? (
              <Btn small kind="danger" label="Pause matching" onPress={() => pauseForIncident(i.id)} />
            ) : s.id === 'notice' ? (
              <Pill label="Below" tone="warn" />
            ) : s.id === 'resetup' ? (
              <Pill label={`Waiting for ${locked?.name.split(' ')[0] ?? 'teacher'}`} tone="off" />
            ) : (
              <Btn small label="Mark done" onPress={() => completeIncidentStep(i.id, s.id)} />
            );
            return (
              <ListRow
                key={s.id}
                left={
                  <View style={{ width: 22, alignItems: 'center' }}>
                    <Icon name={s.doneAt ? 'check' : 'clock'} color={s.doneAt ? p.ok : p.muted} size={18} weight={2.4} />
                  </View>
                }
                title={s.label}
                subtitle={s.doneAt ? `${dateTime(s.doneAt)} · ${s.by}` : 'Open'}
                right={right}
              />
            );
          })}
        </List>
        {d.dpia.processingPaused && i.highRisk ? <Txt v="tiny" muted>Face matching is paused: teachers see a banner and mark by hand. Resume it from the overview when the incident is contained.</Txt> : null}
      </Section>

      {i.highRisk ? (
        <Section title="Tell the people affected (GDPR Art. 34)">
          {i.noticeSentAt ? (
            <Banner tone="ok" title={`Notice sent ${dateTime(i.noticeSentAt)}`} body={`${affected.length} students of ${d.classes.find((c) => c.id === i.classId)?.name} whose templates were affected, and their parents, got it in their inbox.`} />
          ) : (
            <Card>
              <Segmented
                value={lang}
                onChange={setLang}
                options={[
                  { value: 'cs', label: 'Čeština' },
                  { value: 'sk', label: 'Slovenčina' },
                  { value: 'en', label: 'English' },
                ]}
              />
              <Txt bold>{notice.subject}</Txt>
              <Txt v="small">{notice.body}</Txt>
              <Btn
                kind="primary"
                busy={busy}
                label={`Send to ${affected.length} students and their parents (${recipients} people)`}
                onPress={async () => {
                  setBusy(true);
                  await sendIncidentNotice(i.id, lang);
                  setBusy(false);
                }}
              />
            </Card>
          )}
        </Section>
      ) : null}

      <Section title="Timeline" right={<Btn small kind="ghost" label="Export" onPress={() => exportFile(`incident-timeline-${i.id}.txt`, timelineText, 'text/plain')} />}>
        <List>
          {timeline.map((e, k) => (
            <ListRow key={`${e.at}-${k}`} title={e.text} subtitle={dateTime(e.at)} />
          ))}
        </List>
      </Section>

      <Section title="Pre-filled report">
        <Card>
          <Row>
            <Txt v="small" style={{ flex: 1 }}>
              {report}
            </Txt>
          </Row>
        </Card>
      </Section>
    </Screen>
  );
}
