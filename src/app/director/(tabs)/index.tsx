import { View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { Card, Grid, Kpi, Screen, Section, Txt, pct } from '@/components/ui';
import { dateLabelFromYmd } from '@/lib/time';
import { useData, useNow } from '@/server/db';
import { successMetrics } from '@/server/selectors';
import { usePalette } from '@/theme';

/** Success metrics from the plan: time per attendance, accuracy, teacher adoption, enrolment. */
export default function DirectorOverview() {
  const d = useData();
  const t = useNow();
  const m = successMetrics(d, t);
  return (
    <Screen title="Overview" subtitle={`${d.school.name} · last 30 days`}>
      <Grid>
        <Kpi value={`${m.avgSeconds.toFixed(1)} s`} label="photo to confirmed list (target < 10 s)" tone={m.avgSeconds < 10 ? 'ok' : 'warn'} />
        <Kpi value={pct(m.accuracy, 1)} label="correct matches before review (target ≥ 98 %)" tone={m.accuracy >= 0.98 ? 'ok' : 'warn'} />
        <Kpi value={`${m.activeTeachers}/${m.teachers}`} label="teachers using it" />
        <Kpi value={m.lessonsThisMonth} label="lessons recorded" />
        <Kpi value={pct(m.enrolmentCompletion)} label="of consenting students enrolled" />
        <Kpi value={pct(m.consentRate)} label="students who said yes" />
      </Grid>
      <Card tone="ok">
        <Txt bold>About {m.minutesSaved} minutes of teaching time saved</Txt>
        <Txt v="small">Compared with a 1.5-minute roll-call per lesson. Roll-call costs the school about 490 CZK of teacher time per student per year.</Txt>
      </Card>
      <Section title="Lessons recorded per day">
        <Card>
          <DailyChart daily={m.daily} />
        </Card>
      </Section>
      <Txt v="tiny" muted>
        Consent rate is shown for information only. It does not change the price, so nobody has a reason to push students to say yes.
      </Txt>
    </Screen>
  );
}

function DailyChart({ daily }: { daily: { date: string; count: number }[] }) {
  const p = usePalette();
  const W = 340;
  const H = 150;
  const max = Math.max(4, ...daily.map((x) => x.count));
  const bw = (W - 20) / daily.length;
  return (
    <View>
      <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }}>
        <Line x1={10} x2={W - 10} y1={H - 22} y2={H - 22} stroke={p.line} />
        {daily.map((x, i) => {
          const h = ((H - 40) * x.count) / max;
          return (
            <Rect key={x.date} x={10 + i * bw + 3} y={H - 22 - h} width={bw - 6} height={Math.max(h, 0.5)} rx={2} fill={x.count ? p.accent : p.line} />
          );
        })}
        {daily.map((x, i) =>
          i % 3 === 0 || i === daily.length - 1 ? (
            <SvgText key={`t${x.date}`} x={10 + i * bw + bw / 2} y={H - 6} fontSize={9} textAnchor="middle" fill={p.muted} fontFamily="sans-serif">
              {dateLabelFromYmd(x.date).split(' ').slice(1).join(' ')}
            </SvgText>
          ) : null,
        )}
        <SvgText x={12} y={12} fontSize={9} fill={p.muted} fontFamily="sans-serif">
          max {max}
        </SvgText>
      </Svg>
    </View>
  );
}
