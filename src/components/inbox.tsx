import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { dateTime } from '@/lib/time';
import { useData } from '@/server/db';
import { usePalette } from '@/theme';

import { Empty, Screen, Txt } from './ui';

/** The person's mailbox: every e-mail AttendAI (Amazon SES in production) sent them. */
export function InboxScreen({ email, title }: { email: string; title: string }) {
  const p = usePalette();
  const d = useData();
  const mails = d.outbox.filter((m) => m.to === email).sort((a, b) => b.at - a.at);
  return (
    <Screen title={title} subtitle={email}>
      {mails.length === 0 ? <Empty title="No e-mails" /> : null}
      {mails.map((m) => (
        <Pressable
          key={m.id}
          accessibilityRole="button"
          onPress={() => router.push(`/mail/${m.id}`)}
          style={({ pressed }) => ({ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, borderWidth: m.read ? 1 : 0, borderColor: p.line, backgroundColor: m.read ? p.surface : p.accentSoft, opacity: pressed ? 0.8 : 1 })}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt v="small" bold={!m.read}>
              {m.subject}
            </Txt>
            <Txt v="tiny" muted numberOfLines={1}>
              {m.body.replace(/\n+/g, ' ')}
            </Txt>
          </View>
          <Txt v="tiny" muted>
            {dateTime(m.at).split(', ')[0]}
          </Txt>
        </Pressable>
      ))}
    </Screen>
  );
}
