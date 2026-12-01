import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { Btn, Card, Screen, Txt } from '@/components/ui';
import { dateTime } from '@/lib/time';
import { markRead } from '@/server/api';
import { useData } from '@/server/db';

export default function MailView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useData();
  const m = d.outbox.find((x) => x.id === id);
  useEffect(() => {
    if (m && !m.read) markRead(m.id);
  }, [m]);
  if (!m) return <Screen title="E-mail not found" back />;
  return (
    <Screen title="E-mail" back footer={m.action ? <Btn kind="primary" label={m.action.label} onPress={() => router.push(m.action!.href as never)} /> : undefined}>
      <Txt v="h2">{m.subject}</Txt>
      <Txt v="tiny" muted>
        From {d.school.name} via AttendAI · {dateTime(m.at)} · to {m.to}
      </Txt>
      <Card>
        <Txt>{m.body}</Txt>
      </Card>
      <Txt v="tiny" muted>
        {d.school.name} is the data controller. AttendAI processes data on its behalf. Every e-mail has a link to withdraw consent.
      </Txt>
    </Screen>
  );
}
