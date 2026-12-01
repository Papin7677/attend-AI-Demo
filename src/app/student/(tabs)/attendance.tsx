import { AttendanceHistory } from '@/components/history';
import { useUserId } from '@/server/db';

export default function StudentAttendance() {
  return <AttendanceHistory studentId={useUserId()} who="student" />;
}
