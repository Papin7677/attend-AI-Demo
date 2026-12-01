import { PrivacyScreen } from '@/components/privacy';
import { useUserId } from '@/server/db';

export default function StudentPrivacy() {
  return <PrivacyScreen studentId={useUserId()} who="student" />;
}
