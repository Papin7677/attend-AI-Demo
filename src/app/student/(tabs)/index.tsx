import { InboxScreen } from '@/components/inbox';
import { useData, useUserId } from '@/server/db';

export default function StudentInbox() {
  const d = useData();
  const uid = useUserId();
  const me = d.students.find((s) => s.id === uid)!;
  return <InboxScreen email={me.email} title="Inbox" />;
}
