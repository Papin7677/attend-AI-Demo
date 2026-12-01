import { PrivacyScreen } from '@/components/privacy';
import { useData, useUserId } from '@/server/db';

export default function ParentPrivacy() {
  const d = useData();
  const uid = useUserId();
  const me = d.parents.find((p) => p.id === uid)!;
  return <PrivacyScreen studentId={me.childIds[0]} who="parent" />;
}
