import { AttendanceHistory } from '@/components/history';
import { useData, useUserId } from '@/server/db';

export default function ChildAttendance() {
  const d = useData();
  const uid = useUserId();
  const me = d.parents.find((p) => p.id === uid)!;
  return <AttendanceHistory studentId={me.childIds[0]} who="parent" />;
}
