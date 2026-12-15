import { useColorScheme } from 'react-native';

// Maturitní tablo: an aubergine board for the shell, gilt only on the board, warm-neutral paper for work.
// Status is an icon plus text, never a traffic light: done is aubergine, "needs a decision" is ink,
// inactive is grey, and red is kept for what is actually urgent.
const light = {
  bg: '#F6F4F0',
  surface: '#FFFFFF',
  surface2: '#F0ECE7',
  ink: '#1E1A1D',
  muted: '#6A5F65',
  line: '#E3DDD8',
  accent: '#3B1F2B',
  accentInk: '#FFFFFF',
  accentSoft: '#EFE7EA',
  accentMid: '#A88D99',
  shell: '#3B1F2B',
  shellInk: '#F6EFF2',
  shellMuted: '#BFA8B2',
  shellRaised: '#4C2B3A',
  gilt: '#C9A55A',
  giltInk: '#2A1520',
  ok: '#3B1F2B',
  okSoft: '#EFE7EA',
  warn: '#1E1A1D',
  warnSoft: '#ECE7E3',
  off: '#6A5F65',
  offSoft: '#EAE5E1',
  bad: '#B23A3A',
  badSoft: '#F7E4E2',
  wall: '#E7DFD0',
  floor: '#CFC1A8',
  desk: '#A57E57',
  board: '#2E4A40',
  chalk: '#E9F0EA',
  win: '#BFD9E4',
  scrim: 'rgba(22,10,16,0.5)',
};

const dark: Palette = {
  bg: '#141013',
  surface: '#1D171B',
  surface2: '#251E23',
  ink: '#F1ECEE',
  muted: '#A99DA3',
  line: '#352B31',
  accent: '#DCC3CF',
  accentInk: '#2A1520',
  accentSoft: '#2C2228',
  accentMid: '#7D6470',
  shell: '#2A1520',
  shellInk: '#F6EFF2',
  shellMuted: '#B29AA5',
  shellRaised: '#3A2230',
  gilt: '#C9A55A',
  giltInk: '#2A1520',
  ok: '#DCC3CF',
  okSoft: '#2C2228',
  warn: '#F1ECEE',
  warnSoft: '#2A2327',
  off: '#A99DA3',
  offSoft: '#2A2327',
  bad: '#E8857B',
  badSoft: '#3A201E',
  wall: '#3A362F',
  floor: '#2E2A24',
  desk: '#6E5139',
  board: '#1F3A31',
  chalk: '#CFE0D4',
  win: '#3D5763',
  scrim: 'rgba(0,0,0,0.6)',
};

export type Palette = typeof light;
export type Tone = 'ok' | 'warn' | 'off' | 'bad' | 'acc';

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export function toneColors(p: Palette, tone: Tone): { fg: string; bg: string } {
  switch (tone) {
    case 'ok':
      return { fg: p.ok, bg: p.okSoft };
    case 'warn':
      return { fg: p.warn, bg: p.warnSoft };
    case 'off':
      return { fg: p.off, bg: p.offSoft };
    case 'bad':
      return { fg: p.bad, bg: p.badSoft };
    default:
      return { fg: p.accent, bg: p.accentSoft };
  }
}

/** Figures that line up in columns and don't jitter as they count. */
export const tabular = { fontVariant: ['tabular-nums' as const] };
