import { router } from 'expo-router';

import { AttendanceHistory } from '@/components/history';
import { Btn } from '@/components/ui';
import { useUserId } from '@/server/db';

export default function StudentAttendance() {
  return <AttendanceHistory studentId={useUserId()} who="student" top={<Btn label="Scan class QR code" onPress={() => router.push('/student/checkin')} />} />;
}
