import { View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';

import { Card, Figures, Figure, Screen, Section, Txt, pct } from '@/components/ui';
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
      <Figures>
        <Figure value={`${m.avgSeconds.toFixed(1)} s`} label="Photo to confirmed list (target under 10 s)" tone={m.avgSeconds < 10 ? 'ok' : 'bad'} />
        <Figure value={pct(m.accuracy, 1)} label={"Correct matches before review (target ≥\u00a098\u00a0%)"} tone={m.accuracy >= 0.98 ? 'ok' : 'bad'} />
        <Figure value={`${m.activeTeachers}/${m.teachers}`} label="Teachers using it" />
        <Figure value={m.lessonsThisMonth} label="Lessons recorded" />
        <Figure value={pct(m.enrolmentCompletion)} label="Consenting students who are enrolled" />
        <Figure value={pct(m.consentRate)} label="Students who said yes" />
      </Figures>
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
    <View style={{ width: '100%', maxWidth: W * 1.6, alignSelf: 'center' }}>
      <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }}>
        <Line x1={10} x2={W - 10} y1={H - 22} y2={H - 22} stroke={p.line} />
        {daily.map((x, i) => {
          const h = ((H - 40) * x.count) / max;
          return (
            <G key={x.date}>
              <Rect x={10 + i * bw + 3} y={H - 22 - h} width={bw - 6} height={Math.max(h, 0.5)} rx={2} fill={x.count ? p.accent : p.line} />
              {x.count ? (
                <SvgText x={10 + i * bw + bw / 2} y={H - 26 - h} fontSize={9} textAnchor="middle" fill={p.ink} fontFamily="sans-serif">
                  {x.count}
                </SvgText>
              ) : null}
            </G>
          );
        })}
        {daily.map((x, i) =>
          (daily.length - 1 - i) % 3 === 0 ? (
            <SvgText key={`t${x.date}`} x={10 + i * bw + bw / 2} y={H - 6} fontSize={9} textAnchor="middle" fill={p.muted} fontFamily="sans-serif">
              {dateLabelFromYmd(x.date).split(' ').slice(1).join(' ')}
            </SvgText>
          ) : null,
        )}
      </Svg>
    </View>
  );
}
