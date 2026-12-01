import { useLocalSearchParams } from 'expo-router';

import { PrivacyScreen } from '@/components/privacy';
import { useSession } from '@/server/db';

/** Opened from the withdraw link in e-mails. */
export default function Privacy() {
  const { student } = useLocalSearchParams<{ student: string }>();
  const session = useSession();
  return <PrivacyScreen studentId={student} who={session?.role === 'parent' ? 'parent' : 'student'} back />;
}
