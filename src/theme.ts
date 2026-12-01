import { useColorScheme } from 'react-native';

const light = {
  bg: '#EDF1F2',
  surface: '#FFFFFF',
  surface2: '#F5F7F8',
  ink: '#14222A',
  muted: '#5A6A72',
  line: '#D6DFE2',
  accent: '#1B6870',
  accentInk: '#FFFFFF',
  accentSoft: '#DAEDEE',
  ok: '#2C8553',
  okSoft: '#DFF1E6',
  warn: '#B87308',
  warnSoft: '#FAEED3',
  off: '#77858E',
  offSoft: '#E6EBED',
  bad: '#B4433A',
  badSoft: '#F6E0DC',
  wall: '#E7DFD0',
  floor: '#CFC1A8',
  desk: '#A57E57',
  board: '#2E4A40',
  chalk: '#E9F0EA',
  win: '#BFD9E4',
  scrim: 'rgba(10,18,22,0.45)',
};

const dark: Palette = {
  bg: '#0E1417',
  surface: '#161F24',
  surface2: '#1C272D',
  ink: '#E4EBEE',
  muted: '#96A6AE',
  line: '#2A373E',
  accent: '#5DB9C1',
  accentInk: '#0B1A1D',
  accentSoft: '#18363A',
  ok: '#5CC38A',
  okSoft: '#173327',
  warn: '#E2A443',
  warnSoft: '#3A2D14',
  off: '#8D9BA3',
  offSoft: '#253137',
  bad: '#E07A70',
  badSoft: '#3B201D',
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

export const mono = { fontFamily: 'monospace', fontVariant: ['tabular-nums' as const] };
