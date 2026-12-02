import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';

import { Banner, Bar, Btn, Card, Figures, Figure, List, ListRow, Row, Screen, Section, Txt, pct } from '@/components/ui';
import { dateTime } from '@/lib/time';
import { raiseWithVendor } from '@/server/api';
import { useData } from '@/server/db';
import { consentStats, GROUP_REPORT, liveAccuracy } from '@/server/selectors';
import { usePalette } from '@/theme';

/** Proof that consent, deletion and accuracy work as promised. */
export default function Monitoring() {
  const p = usePalette();
  const d = useData();
  const [busy, setBusy] = useState(false);
  const acc = liveAccuracy(d);
  const raised = d.vendorTickets.length > 0;
  return (
    <Screen title="Monitoring" subtitle="Consents, deletions, accuracy">
      <Section title="Consents by class">
        <List>
          {d.classes.map((c) => {
            const s = consentStats(d, c.id);
            return (
              <View key={c.id} style={{ padding: 12, gap: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt v="small" bold>
                    {c.name}
                  </Txt>
                  <Txt v="tiny" muted>
                    {s.enrolled} in · {s.optedOut} out · {s.withdrawn} withdrew · {s.pending + s.awaitingEnrol} open
                  </Txt>
                </Row>
                <Bar parts={[{ value: s.enrolled, color: p.accent }, { value: s.awaitingEnrol + s.pending, color: p.accentMid }, { value: s.optedOut + s.withdrawn, color: p.off }]} />
              </View>
            );
          })}
        </List>
      </Section>

      <Section title="Accuracy at this school">
        <Figures>
          <Figure value={pct(acc.rate, 1)} label={"Correct matches before review (target ≥\u00a098\u00a0%)"} tone={acc.rate >= 0.98 ? 'ok' : 'bad'} />
          <Figure value={acc.corrections} label="Teacher corrections" />
        </Figures>
        <Txt v="tiny" muted>
          From {d.sessions.filter((s) => s.status === 'confirmed').length} confirmed lessons. Unsure faces ({acc.unsure}) and teacher corrections count as misses.
        </Txt>
      </Section>

      <Section title="Error rates per group · vendor test report">
        <Card>
          <GroupChart />
        </Card>
        {raised ? (
          <Banner tone="ok" title="Raised with AttendAI" body={`Ticket sent ${dateTime(d.vendorTickets[0].at)}. Threshold tuning is planned from pilot data. Teachers still confirm every list.`} />
        ) : (
          <Banner
            tone="warn"
            title="Skin tone V–VI is below target: 97.8 %"
            body="Wrong matches stay under 1 in 1,000 for every group, and the teacher fixes misses. The gap should still be closed."
            action={
              <Btn
                small
                busy={busy}
                label="Raise with vendor"
                onPress={async () => {
                  setBusy(true);
                  await raiseWithVendor('Correct-match rate for skin tone V–VI is 97.8 %, below the 98 % target');
                  setBusy(false);
                }}
                style={{ alignSelf: 'flex-start' }}
              />
            }
          />
        )}
      </Section>

      <Section title="Deletion log">
        <List>
          {d.deletions.slice(0, 15).map((x) => (
            <ListRow key={x.id} title={`${x.what} · ${x.subject}`} subtitle={`${dateTime(x.at)} · ${x.reason}`} />
          ))}
        </List>
        <Txt v="tiny" muted>
          Class photos are not listed: they are never stored. Deletions are re-applied after any backup restore.
        </Txt>
      </Section>
    </Screen>
  );
}

function GroupChart() {
  const p = usePalette();
  const W = 340;
  const x0 = 104;
  const x1 = 300;
  const lo = 96;
  const hi = 100;
  const sx = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  const rows: { kind: 'g' | 'r'; label: string; v?: number; y: number }[] = [];
  let y = 34;
  for (const g of GROUP_REPORT) {
    rows.push({ kind: 'g', label: g.group.toUpperCase(), y });
    y += 18;
    for (const r of g.rows) {
      rows.push({ kind: 'r', label: r.label, v: r.correct, y });
      y += 22;
    }
    y += 6;
  }
  const H = y + 8;
  return (
    <View style={{ width: '100%', maxWidth: W * 1.6, alignSelf: 'center' }}>
    <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }} accessibilityLabel="Correct-match rate per group">
      {[96, 97, 98, 99, 100].map((v) => (
        <SvgText key={v} x={sx(v)} y={14} textAnchor="middle" fontSize={10} fill={p.muted} fontFamily="sans-serif">
          {v} %
        </SvgText>
      ))}
      {[96, 97, 99, 100].map((v) => (
        <Line key={`l${v}`} x1={sx(v)} x2={sx(v)} y1={20} y2={H - 14} stroke={p.line} strokeDasharray="2 3" />
      ))}
      <Line x1={sx(98)} x2={sx(98)} y1={20} y2={H - 14} stroke={p.ink} strokeWidth={1} strokeDasharray="3 3" />
      <SvgText x={sx(98) + 4} y={H - 3} fontSize={10} fill={p.ink} fontFamily="sans-serif">
        target 98 %
      </SvgText>
      {rows.map((r) =>
        r.kind === 'g' ? (
          <SvgText key={r.label} x={0} y={r.y} fontSize={9.5} fontWeight="700" fill={p.ink} fontFamily="sans-serif">
            {r.label}
          </SvgText>
        ) : (
          <G key={r.label}>
            <SvgText x={8} y={r.y + 4} fontSize={11} fill={p.ink} fontFamily="sans-serif">
              {r.label}
            </SvgText>
            <Line x1={x0} x2={sx(r.v!)} y1={r.y} y2={r.y} stroke={p.line} strokeWidth={2} />
            <Circle cx={sx(r.v!)} cy={r.y} r={5} fill={r.v! < 98 ? p.bad : p.accent} />
            <SvgText x={sx(r.v!) + 8} y={r.y + 4} fontSize={10} fill={p.ink} fontFamily="sans-serif">
              {r.v!.toFixed(1)}
            </SvgText>
          </G>
        ),
      )}
    </Svg>
    </View>
  );
}
