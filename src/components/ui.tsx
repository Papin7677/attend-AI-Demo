import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  type SwitchProps,
  Text,
  TextInput,
  type TextInputProps,
  useWindowDimensions,
  type TextProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hm } from '@/lib/time';
import { signOut } from '@/server/api';
import { useDemo, useSession } from '@/server/db';
import { tabular, type Tone, toneColors, usePalette } from '@/theme';

import { Icon, type IconName } from './icons';

type Variant = 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'tiny';

export function Txt({ v = 'body', muted, color, center, bold, style, ...rest }: TextProps & { v?: Variant; muted?: boolean; color?: string; center?: boolean; bold?: boolean }) {
  const p = usePalette();
  const base: Record<Variant, TextStyle> = {
    h1: { fontSize: 26, fontWeight: '700', letterSpacing: -0.3 },
    h2: { fontSize: 20, fontWeight: '700', letterSpacing: -0.2 },
    h3: { fontSize: 17, fontWeight: '700' },
    body: { fontSize: 15, lineHeight: 21 },
    small: { fontSize: 13.5, lineHeight: 19 },
    tiny: { fontSize: 11.5, lineHeight: 15 },
  };
  // A custom fontSize must not inherit the body's 21 px line height, or large type overlaps the next line.
  const own = StyleSheet.flatten(style) as TextStyle | undefined;
  const fit = own?.fontSize && !own.lineHeight ? { lineHeight: Math.round(own.fontSize * 1.2) } : null;
  return (
    <Text
      {...rest}
      style={[base[v], { color: color ?? (muted ? p.muted : p.ink) }, center && { textAlign: 'center' }, bold && { fontWeight: '700' }, style, fit]}
    />
  );
}

/** Screen with optional header (title + back), scrolling body and a pinned footer. */
export function Screen({
  children,
  title,
  subtitle,
  back,
  right,
  footer,
  overlay,
  scroll = true,
}: PropsWithChildren<{ title?: string; subtitle?: string; back?: boolean; right?: ReactNode; footer?: ReactNode; overlay?: ReactNode; scroll?: boolean }>) {
  const p = usePalette();
  const demo = useDemo();
  const session = useSession();
  const { width } = useWindowDimensions();
  // On a laptop the content keeps a readable column instead of stretching edge to edge.
  const col: ViewStyle = width >= 760 ? { width: '100%', maxWidth: 880, alignSelf: 'center' } : {};
  // Every signed-in screen without a back button (the tab screens) offers sign-out in its header.
  const showSignOut = !!session && !back;
  const signOutBtn = showSignOut ? (
    <Btn
      small
      kind="ghost"
      label="Sign out"
      onPress={() => {
        signOut();
        router.replace('/');
      }}
    />
  ) : null;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: p.bg }}>
      {!demo.online ? (
        <View style={{ backgroundColor: p.warnSoft, paddingVertical: 4, paddingHorizontal: 16 }}>
          <Txt v="tiny" color={p.warn} center bold>
            Offline · changes are queued on this device
          </Txt>
        </View>
      ) : null}
      {demo.online && demo.server === 'down' && session ? (
        <View style={{ backgroundColor: p.badSoft, paddingVertical: 4, paddingHorizontal: 16 }}>
          <Txt v="tiny" color={p.bad} center bold>
            AttendAI matching is down{demo.serverDownSince ? ` since ${hm(demo.serverDownSince)}` : ''} · take attendance by hand, nothing else is affected
          </Txt>
        </View>
      ) : null}
      {title || showSignOut ? (
        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: width >= 760 ? 20 : 8, paddingBottom: title ? 8 : 0 }, col]}>
          {back ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface, borderWidth: 1, borderColor: p.line }}>
              <Icon name="back" color={p.ink} size={20} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1, paddingLeft: back ? 0 : 4 }}>
            {title ? (
              <Txt v="h2" numberOfLines={1}>
                {title}
              </Txt>
            ) : null}
            {subtitle ? (
              <Txt v="small" muted numberOfLines={1}>
                {subtitle}
              </Txt>
            ) : null}
          </View>
          {right}
          {signOutBtn}
        </View>
      ) : null}
      {scroll ? (
        <ScrollView contentContainerStyle={[{ padding: 16, paddingTop: title ? 4 : 16, gap: 12, paddingBottom: 32 }, col]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, padding: 16, gap: 12 }, col]}>{children}</View>
      )}
      {footer ? (
        <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: p.line, backgroundColor: p.surface }}>
          <View style={[{ padding: 16, paddingTop: 12, gap: 8 }, col]}>{footer}</View>
        </View>
      ) : null}
      {overlay}
    </SafeAreaView>
  );
}

export function Card({ children, style, tone, onPress }: PropsWithChildren<{ style?: ViewStyle; tone?: Tone; onPress?: () => void }>) {
  const p = usePalette();
  // "Needs a decision" is an ink outline on the plain surface; the other tones are a tint.
  const outline = tone === 'warn';
  const t = tone && !outline ? toneColors(p, tone) : null;
  const s: ViewStyle = { backgroundColor: t ? t.bg : p.surface, borderRadius: 14, borderWidth: t ? 0 : 1, borderColor: outline ? p.warn : p.line, padding: 14, gap: 8 };
  if (onPress)
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  return <View style={[s, style]}>{children}</View>;
}

export function Btn({ label, onPress, kind = 'default', disabled, small, busy, style }: { label: string; onPress: () => void; kind?: 'primary' | 'default' | 'danger' | 'ghost' | 'gilt'; disabled?: boolean; small?: boolean; busy?: boolean; style?: ViewStyle }) {
  const p = usePalette();
  const c = {
    primary: { bg: p.accent, fg: p.accentInk, border: p.accent },
    default: { bg: p.surface, fg: p.ink, border: p.line },
    danger: { bg: p.surface, fg: p.bad, border: p.bad },
    ghost: { bg: 'transparent', fg: p.accent, border: 'transparent' },
    gilt: { bg: p.gilt, fg: p.giltInk, border: p.gilt },
  }[kind];
  const off = disabled || busy;
  // Disabled buttons often carry the reason ("4 left to check"), so they stay readable: grey sheet, muted text.
  const shown = disabled ? { bg: p.surface2, fg: p.muted, border: p.line } : c;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: shown.bg, borderColor: shown.border, borderWidth: 1, borderRadius: small ? 9 : 12, paddingVertical: small ? 6 : 12, paddingHorizontal: small ? 10 : 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: pressed ? 0.8 : 1 },
        style,
      ]}>
      {busy ? <ActivityIndicator size="small" color={shown.fg} /> : null}
      <Text style={{ color: shown.fg, fontWeight: '600', fontSize: small ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}

const STATUS_ICON: Record<Tone, IconName | null> = { ok: 'check', warn: 'clock', off: 'minus', bad: 'alert', acc: null };

/** A status: drawn icon plus plain text. Done = tick, needs a decision = clock (bold ink), inactive = dash, urgent = alert (red). `acc` is a plain tag. */
export function Pill({ label, tone = 'acc' }: { label: string; tone?: Tone }) {
  const p = usePalette();
  const icon = STATUS_ICON[tone];
  const color = tone === 'acc' ? p.muted : toneColors(p, tone).fg;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
      {icon ? <Icon name={icon} color={color} size={14} weight={2.2} /> : null}
      <Text style={{ ...tabular, color, fontSize: 12.5, fontWeight: tone === 'warn' || tone === 'bad' ? '700' : '600', flexShrink: 1 }}>{label}</Text>
    </View>
  );
}

export function Row({ children, style, gap = 8 }: PropsWithChildren<{ style?: ViewStyle; gap?: number }>) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

/** Bordered list with dividers. Each child is a row; rows with onPress are tappable. */
export function List({ children }: PropsWithChildren) {
  const p = usePalette();
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={{ borderWidth: 1, borderColor: p.line, borderRadius: 12, backgroundColor: p.surface, overflow: 'hidden' }}>
      {items.map((c, i) => (
        <View key={i} style={{ borderTopWidth: i ? 1 : 0, borderColor: p.line }}>
          {c}
        </View>
      ))}
    </View>
  );
}

export function ListRow({ title, subtitle, right, left, onPress }: { title: string; subtitle?: string; right?: ReactNode; left?: ReactNode; onPress?: () => void }) {
  const p = usePalette();
  const body = (
    <>
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt v="small" bold numberOfLines={2}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="tiny" muted numberOfLines={3}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
      {onPress ? <Icon name="chevron" color={p.muted} size={18} /> : null}
    </>
  );
  const s: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11 };
  if (onPress)
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s, pressed && { backgroundColor: p.surface2 }]}>
        {body}
      </Pressable>
    );
  return <View style={s}>{body}</View>;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: p.surface2, borderColor: p.line, borderWidth: 1, borderRadius: 10, padding: 3 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={{ flex: 1, paddingVertical: 8, borderRadius: 7, alignItems: 'center', backgroundColor: on ? p.surface : 'transparent' }}>
            <Text style={{ fontSize: 13.5, fontWeight: on ? '600' : '500', color: on ? p.ink : p.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chips<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const p = usePalette();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: on ? p.accent : p.line, backgroundColor: on ? p.accent : p.surface }}>
            <Txt v="small" color={on ? p.accentInk : p.ink} bold>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Steps({ steps, done }: { steps: string[]; done: number }) {
  const p = usePalette();
  return (
    <View style={{ gap: 8 }}>
      {steps.map((s, i) => {
        const isDone = i < done;
        const running = i === done;
        return (
          <Row key={s} gap={10}>
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: isDone ? p.ok : running ? p.accent : p.line, backgroundColor: isDone ? p.ok : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {running ? <ActivityIndicator size="small" color={p.accent} style={{ transform: [{ scale: 0.6 }] }} /> : isDone ? <Icon name="check" color={p.surface} size={13} weight={3} /> : null}
            </View>
            <Txt v="small" muted={!isDone} style={{ flex: 1 }}>
              {s}
            </Txt>
          </Row>
        );
      })}
    </View>
  );
}

export function Status({ icon, tone = 'ok', title, body }: { icon: IconName; tone?: Tone; title: string; body?: string }) {
  const p = usePalette();
  const t = toneColors(p, tone);
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={t.fg} size={30} weight={2.4} />
      </View>
      <Txt v="h3" center>
        {title}
      </Txt>
      {body ? (
        <Txt v="small" muted center>
          {body}
        </Txt>
      ) : null}
    </View>
  );
}

export function Banner({ tone, title, body, action }: { tone: Tone; title: string; body?: string; action?: ReactNode }) {
  return (
    <Card tone={tone}>
      <Txt bold>{title}</Txt>
      {body ? <Txt v="small">{body}</Txt> : null}
      {action}
    </Card>
  );
}

/** Key figures as a ruled list: label on the left, the number right-aligned so a column of them scans. */
export function Figures({ children }: PropsWithChildren) {
  return <List>{children}</List>;
}

export function Figure({ value, label, tone }: { value: string | number; label: string; tone?: Tone }) {
  const p = usePalette();
  const c = tone && tone !== 'acc' ? toneColors(p, tone).fg : p.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 12, paddingVertical: 10 }}>
      <Txt v="small" style={{ flex: 1 }}>
        {label}
      </Txt>
      <Txt style={{ ...tabular, fontSize: 17, fontWeight: '600', textAlign: 'right' }} color={c}>
        {value}
      </Txt>
    </View>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const p = usePalette();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 4 }}>
      <Txt v="small" bold>
        {label}
      </Txt>
      <TextInput
        placeholderTextColor={p.muted}
        {...rest}
        style={[{ borderWidth: 1, borderColor: p.line, borderRadius: 10, backgroundColor: p.surface, color: p.ink, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 }, style]}
      />
    </View>
  );
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
      <Txt bold center>
        {title}
      </Txt>
      {body ? (
        <Txt v="small" muted center>
          {body}
        </Txt>
      ) : null}
    </Card>
  );
}

export function Section({ title, right, children }: PropsWithChildren<{ title: string; right?: ReactNode }>) {
  return (
    <View style={{ gap: 8, paddingTop: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt style={{ fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{title}</Txt>
        {right}
      </Row>
      {children}
    </View>
  );
}

export function Bar({ parts }: { parts: { value: number; color: string }[] }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: p.offSoft }}>
      {parts.map((x, i) => (
        <View key={i} style={{ flex: x.value, backgroundColor: x.color }} />
      ))}
    </View>
  );
}

// Non-breaking space: a line never splits a number from its unit.
/** Switch in the palette: aubergine track when on, white thumb (the web default is a stock teal). */
export function Toggle(props: SwitchProps) {
  const p = usePalette();
  const web = { activeThumbColor: p.surface } as object;
  return <Switch trackColor={{ true: p.accent, false: p.line }} thumbColor={p.surface} {...web} {...props} />;
}

export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}\u00a0%`;
