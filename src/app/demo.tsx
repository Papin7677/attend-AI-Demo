import { router } from 'expo-router';
import { useState } from 'react';
import { Switch } from 'react-native';

import { Btn, Card, Row, Screen, Section, Txt } from '@/components/ui';
import { processQueue, runRetention, signOut, startIncident } from '@/server/api';
import { resetAll, setDemo, useData, useDemo, useNow, useServer } from '@/server/db';
import { DAY, HOUR, dateTime } from '@/lib/time';
import { usePalette } from '@/theme';

/** Controls for the simulated backend: network, clock, background jobs and data reset. */
export default function Demo() {
  const p = usePalette();
  const demo = useDemo();
  const t = useNow(5000);
  const queued = useData().queue.length;
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const shift = (ms: number) => {
    const before = useServer.getState().db.deletions.length;
    setDemo({ clockOffset: demo.clockOffset + ms });
    setTimeout(() => {
      runRetention();
      const n = useServer.getState().db.deletions.length - before;
      setMsg(n ? `Clock moved. Retention job deleted ${n} template${n === 1 ? '' : 's'}.` : 'Clock moved. Nothing was due for deletion.');
    }, 300);
  };

  return (
    <Screen title="Demo controls" subtitle="Simulated backend" back>
      <Section title="Network">
        <Card>
          <Row>
            <Txt style={{ flex: 1 }} bold>
              Online
            </Txt>
            <Switch
              value={demo.online}
              onValueChange={async (v) => {
                setDemo({ online: v });
                if (v && queued) {
                  setMsg(`Back online: matching ${queued} queued capture${queued === 1 ? '' : 's'}…`);
                  await processQueue();
                  setMsg('Queued captures matched. Open them from the teacher Today screen.');
                }
              }}
              trackColor={{ true: p.accent, false: p.line }}
            />
          </Row>
          <Txt v="tiny" muted>
            Turn off to simulate weak school Wi-Fi. Class photos are queued on the device and matched when the network returns.
          </Txt>
        </Card>
      </Section>

      <Section title="Clock">
        <Card>
          <Txt v="small">
            Server time: <Txt v="small" bold>{dateTime(t)}</Txt>
            {demo.clockOffset ? ` (${Math.round(demo.clockOffset / HOUR)} h ahead)` : ''}
          </Txt>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Btn small label="+1 hour" onPress={() => shift(HOUR)} />
            <Btn small label="+1 day" onPress={() => shift(DAY)} />
            <Btn small label="+7 days" onPress={() => shift(7 * DAY)} />
            <Btn small label="+31 days" onPress={() => shift(31 * DAY)} />
            <Btn small kind="ghost" label="Real time" onPress={() => setDemo({ clockOffset: 0 })} />
          </Row>
          <Txt v="tiny" muted>
            Move time forward to see template deletion (24 h after withdrawal, 30 days after leaving), request deadlines and the 72-hour incident clock.
          </Txt>
        </Card>
      </Section>

      <Section title="Server jobs">
        <Card>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Btn
              small
              label="Run retention job"
              onPress={() => {
                const n = runRetention();
                setMsg(`Retention job deleted ${n} template${n === 1 ? '' : 's'}. Class photos stored: 0.`);
              }}
            />
            <Btn
              small
              label="Simulate security incident"
              onPress={async () => {
                await startIncident();
                setMsg('Incident created. The DPO and director got an e-mail; see the DPO console.');
              }}
            />
          </Row>
        </Card>
      </Section>

      {msg ? <Card tone="acc"><Txt v="small">{msg}</Txt></Card> : null}

      <Section title="Data">
        <Card>
          {confirmReset ? (
            <>
              <Txt v="small">This deletes everything done in the demo and restores the starting data.</Txt>
              <Row>
                <Btn
                  small
                  kind="danger"
                  label="Reset all data"
                  onPress={() => {
                    resetAll();
                    router.replace('/');
                  }}
                />
                <Btn small label="Cancel" onPress={() => setConfirmReset(false)} />
              </Row>
            </>
          ) : (
            <Btn kind="danger" label="Reset demo data…" onPress={() => setConfirmReset(true)} />
          )}
        </Card>
      </Section>

      <Btn
        label="Sign out / switch role"
        onPress={() => {
          signOut();
          router.replace('/');
        }}
      />
    </Screen>
  );
}
