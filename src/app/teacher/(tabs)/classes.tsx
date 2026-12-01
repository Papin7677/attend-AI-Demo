import { router } from 'expo-router';

import { List, ListRow, Pill, Screen, Txt, pct } from '@/components/ui';
import { useData, useUserId } from '@/server/db';
import { absenceAlerts, classAttendance, consentStats } from '@/server/selectors';

export default function Classes() {
  const d = useData();
  const me = useUserId();
  const myClasses = [...new Set(d.lessons.filter((l) => l.teacherId === me).map((l) => l.classId))].sort();
  return (
    <Screen title="Classes">
      <List>
        {myClasses.map((id) => {
          const cls = d.classes.find((c) => c.id === id)!;
          const c = consentStats(d, id);
          const a = classAttendance(d, id);
          const alerts = absenceAlerts(d, [id]).length;
          return (
            <ListRow
              key={id}
              title={`${cls.name}${cls.homeroomId === me ? ' · your homeroom' : ''}`}
              subtitle={`${c.total} students · ${c.enrolled} by face · attendance ${pct(a.rate)} over ${a.sessions} lessons`}
              right={alerts ? <Pill label={`${alerts} alert${alerts > 1 ? 's' : ''}`} tone="bad" /> : undefined}
              left={undefined}
              onPress={() => router.push(`/teacher/class/${id}`)}
            />
          );
        })}
      </List>
      <Txt v="tiny" muted>
        Students who are not enrolled by face are marked by hand. You do not see why; consent details stay with the student and the DPO.
      </Txt>
    </Screen>
  );
}
