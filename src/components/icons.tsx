import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName = 'today' | 'records' | 'classes' | 'account' | 'inbox' | 'calendar' | 'shield' | 'people' | 'mail' | 'sync' | 'chart' | 'doc' | 'list' | 'euro' | 'alert';

/** Simple stroke icons for tab bars. */
export function Icon({ name, color, size = 24 }: { name: IconName; color: ColorValue; size?: number }) {
  const s = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'today' && (
        <>
          <Path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" {...s} />
          <Path d="m8.5 12.5 2.5 2.5 5-5" {...s} />
        </>
      )}
      {name === 'records' && (
        <>
          <Rect x={4} y={4} width={16} height={16} rx={2} {...s} />
          <Path d="M8 9h8M8 13h8M8 17h5" {...s} />
        </>
      )}
      {name === 'classes' && (
        <>
          <Circle cx={8} cy={9} r={3} {...s} />
          <Circle cx={16} cy={9} r={3} {...s} />
          <Path d="M3 19c.8-3 2.8-4.5 5-4.5s4.2 1.5 5 4.5M11 19c.8-3 2.8-4.5 5-4.5s4.2 1.5 5 4.5" {...s} />
        </>
      )}
      {(name === 'account' || name === 'people') && (
        <>
          <Circle cx={12} cy={8} r={4} {...s} />
          <Path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" {...s} />
        </>
      )}
      {(name === 'inbox' || name === 'mail') && (
        <>
          <Rect x={3} y={5} width={18} height={14} rx={2} {...s} />
          <Path d="m3 7 9 6 9-6" {...s} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x={4} y={5} width={16} height={15} rx={2} {...s} />
          <Path d="M8 3v4M16 3v4M4 10h16" {...s} />
        </>
      )}
      {name === 'shield' && (
        <>
          <Path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z" {...s} />
          <Path d="m9 12 2 2 4-4" {...s} />
        </>
      )}
      {name === 'sync' && (
        <>
          <Path d="M20 7a8 8 0 0 0-14.5 1M4 17a8 8 0 0 0 14.5-1" {...s} />
          <Path d="M20 3v4h-4M4 21v-4h4" {...s} />
        </>
      )}
      {name === 'chart' && (
        <>
          <Path d="M4 20V4M4 20h16" {...s} />
          <Path d="M8 16v-4M12 16V8M16 16v-6" {...s} />
        </>
      )}
      {name === 'doc' && (
        <>
          <Path d="M7 3h7l4 4v14H7z" {...s} />
          <Path d="M14 3v4h4M10 12h5M10 16h5" {...s} />
        </>
      )}
      {name === 'list' && <Path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" {...s} />}
      {name === 'euro' && (
        <>
          <Rect x={3} y={6} width={18} height={12} rx={2} {...s} />
          <Circle cx={12} cy={12} r={2.5} {...s} />
        </>
      )}
      {name === 'alert' && (
        <>
          <Path d="M12 4 2.5 20h19z" {...s} />
          <Path d="M12 10v4M12 17h.01" {...s} />
        </>
      )}
    </Svg>
  );
}
