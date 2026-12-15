import { router } from 'expo-router';
import { useState } from 'react';

import { Btn, Card, Row, Screen, Section, Segmented, Txt, Toggle } from '@/components/ui';
import { processQueue, runJobs, runRetention, signOut, startIncident } from '@/server/api';
import { now, resetAll, setDemo, useData, useDemo, useNow, useServer } from '@/server/db';
import { DAY, HOUR, dateTime } from '@/lib/time';

/** Controls for the simulated backend: network, clock, background jobs and data reset. */
export default function Demo() {
  const demo = useDemo();
  const t = useNow(5000);
  const queued = useData().queue.length;
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const shift = (ms: number) => {
    const before = useServer.getState().db.deletions.length;
    setDemo({ clockOffset: demo.clockOffset + ms });
    setTimeout(() => {
      runJobs();
      const n = useServer.getState().db.deletions.length - before;
      setMsg(n ? `Clock moved. Retention job deleted ${n} template${n === 1 ? '' : 's'}.` : 'Clock moved. Background jobs ran: expired captures, retries and deadline warnings are up to date.');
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
            <Toggle
              value={demo.online}
              onValueChange={async (v) => {
                setDemo({ online: v });
                if (v && queued) {
                  setMsg(`Back online: matching ${queued} queued capture${queued === 1 ? '' : 's'}…`);
                  await processQueue();
                  setMsg('Queued captures matched. Open them from the teacher Today screen.');
                }
              }}
            />
          </Row>
          <Txt v="tiny" muted>
            Turn off to simulate weak school Wi-Fi. Class photos are queued on the device and matched when the network returns. In a browser, a real loss of connection turns this off too.
          </Txt>
        </Card>
        <Card>
          <Txt bold>Recognition server</Txt>
          <Segmented
            value={demo.server}
            onChange={(v) => {
              setDemo({ server: v, serverDownSince: v === 'down' ? now() : undefined });
              setMsg(v === 'down' ? 'Server down: captures are queued and retried after 1, 2, 4 and 8 minutes, and given up after 10.' : v === 'slow' ? 'Server slow: matching takes about 45 seconds, like a crowded 8:00.' : 'Server back to normal.');
            }}
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'slow', label: 'Slow' },
              { value: 'down', label: 'Down' },
            ]}
          />
          <Txt v="tiny" muted>
            {"Down: the phone has internet, but our server doesn't answer. Use the clock to see retries and the 10-minute limit."}
          </Txt>
        </Card>
      </Section>

      <Section title="Camera and selfie">
        <Card>
          <Row>
            <Txt style={{ flex: 1 }} bold>
              Use a sample photo when there is no camera
            </Txt>
            <Toggle value={demo.samplePhoto} onValueChange={(v) => setDemo({ samplePhoto: v })} />
          </Row>
          <Txt v="tiny" muted>
            Turn off to show what teachers and students see when the camera is blocked or missing.
          </Txt>
        </Card>
        <Card>
          <Txt bold>Selfie quality checks</Txt>
          <Segmented
            value={demo.selfie}
            onChange={(v) => setDemo({ selfie: v })}
            options={[
              { value: 'random', label: 'Random' },
              { value: 'failFirst', label: 'Fail 1st try' },
              { value: 'pass', label: 'Always pass' },
              { value: 'fail', label: 'Always fail' },
            ]}
          />
          <Txt v="tiny" muted>
            {'"Always fail" shows the way out after 3 tries.'}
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
              label="Incident: teacher account misused"
              onPress={async () => {
                await startIncident('account');
                setMsg("Incident created and Marcus's account locked. The DPO and director got an e-mail; see the DPO console.");
              }}
            />
            <Btn
              small
              label="Incident: face templates exposed"
              onPress={async () => {
                await startIncident('templates');
                setMsg('High-risk incident created. The DPO and director got an e-mail; see the DPO console.');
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
