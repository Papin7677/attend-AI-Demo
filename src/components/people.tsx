import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { Look } from '@/server/types';
import { usePalette } from '@/theme';

/** Illustrated head and shoulders. The app never shows or stores real face images of students. */
export function Person({ look, x, y, r }: { look: Look; x: number; y: number; r: number }) {
  const cap = `M${x - r} ${y - r * 0.05} A${r} ${r} 0 0 1 ${x + r} ${y - r * 0.05} Q${x + r * 0.2} ${y - r * 0.75} ${x - r} ${y - r * 0.05}Z`;
  return (
    <G>
      <Ellipse cx={x} cy={y + r * 1.35} rx={r * 1.4} ry={r * 0.85} fill={look.shirt} />
      <Circle cx={x} cy={y} r={r} fill={look.skin} />
      {look.style === 1 ? (
        <>
          <Rect x={x - r * 1.05} y={y - r * 0.3} width={r * 0.42} height={r * 1.45} rx={r * 0.2} fill={look.hair} />
          <Rect x={x + r * 0.63} y={y - r * 0.3} width={r * 0.42} height={r * 1.45} rx={r * 0.2} fill={look.hair} />
        </>
      ) : null}
      <Path d={cap} fill={look.hair} />
      {look.style === 2 ? <Circle cx={x} cy={y - r * 1.02} r={r * 0.38} fill={look.hair} /> : null}
      <Circle cx={x - r * 0.33} cy={y + r * 0.1} r={r * 0.09} fill="#2a2a2a" />
      <Circle cx={x + r * 0.33} cy={y + r * 0.1} r={r * 0.09} fill="#2a2a2a" />
      <Path d={`M${x - r * 0.28} ${y + r * 0.45} Q${x} ${y + r * 0.62} ${x + r * 0.28} ${y + r * 0.45}`} stroke="#5a3a2a" strokeWidth={r * 0.08} fill="none" strokeLinecap="round" />
    </G>
  );
}

/** List portrait: the same oval mount as the board, with a hairline ring on paper. */
export function Avatar({ look, size = 40, dim }: { look: Look; size?: number; dim?: boolean }) {
  const p = usePalette();
  return <Mount look={look} width={Math.round(size * 0.82)} dim={dim} ring={p.accentMid} bg={p.surface2} />;
}

/** A portrait in an oval mount, as on a maturitní tablo. `ring` is the mount's edge (gilt on the board by default). */
export function Mount({ look, width = 44, dim, ring, dashed, bg }: { look: Look; width?: number; dim?: boolean; ring?: string; dashed?: boolean; bg?: string }) {
  const p = usePalette();
  const clip = `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={{ width, height: width * 1.25, opacity: dim ? 0.42 : 1 }}>
      <Svg width={width} height={width * 1.25} viewBox="0 0 40 50">
        <Defs>
          <ClipPath id={clip}>
            <Ellipse cx={20} cy={25} rx={18.6} ry={23.6} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clip})`}>
          <Rect width={40} height={50} fill={bg ?? p.shellRaised} />
          <Person look={look} x={20} y={22} r={10} />
        </G>
        <Ellipse cx={20} cy={25} rx={18.6} ry={23.6} fill="none" stroke={ring ?? p.gilt} strokeWidth={1.6} strokeDasharray={dashed ? '3 2.4' : undefined} />
      </Svg>
    </View>
  );
}

/** Placeholder for a face the server found but could not match. No crop is shown: photos are already deleted. */
export function UnknownFaceIcon({ size = 40 }: { size?: number }) {
  const p = usePalette();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Rect width={40} height={40} fill={p.warnSoft} />
        <Circle cx={20} cy={17} r={8} fill={p.warn} opacity={0.5} />
        <Ellipse cx={20} cy={33} rx={12} ry={7} fill={p.warn} opacity={0.5} />
        <SvgText x={20} y={21} textAnchor="middle" fontSize={11} fontWeight="700" fill={p.surface} fontFamily="sans-serif">
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

/** Illustrated classroom used as the "sample photo" when no camera is available (web, some emulators). */
export function SampleClassroom({ looks }: { looks: Look[] }) {
  const p = usePalette();
  const rows = [
    { n: 8, y: 122, r: 8.5 },
    { n: 7, y: 154, r: 10.5 },
    { n: 7, y: 190, r: 12.5 },
    { n: 6, y: 232, r: 15 },
  ];
  let k = 0;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 260">
      <Rect width={360} height={260} fill={p.wall} />
      <Rect x={0} y={128} width={360} height={132} fill={p.floor} />
      <Rect x={14} y={18} width={52} height={70} rx={3} fill={p.win} />
      <Rect x={294} y={18} width={52} height={70} rx={3} fill={p.win} />
      <Rect x={104} y={16} width={152} height={62} rx={4} fill={p.board} />
      {rows.map((row, ri) => {
        const m = 38 - ri * 8;
        const w = 360 - 2 * m;
        const people = [];
        for (let j = 0; j < row.n; j++) {
          const look = looks[k++ % Math.max(1, looks.length)];
          if (look) people.push(<Person key={j} look={look} x={m + (w * (j + 0.5)) / row.n + (ri % 2 ? 5 : -3)} y={row.y} r={row.r} />);
        }
        return (
          <G key={ri}>
            {people}
            <Rect x={m - 14} y={row.y + row.r * 1.05} width={360 - 2 * m + 28} height={row.r * 1.1} rx={3} fill={p.desk} />
          </G>
        );
      })}
    </Svg>
  );
}
