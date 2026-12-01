import { InboxScreen } from '@/components/inbox';
import { useData, useUserId } from '@/server/db';

export default function ParentInbox() {
  const d = useData();
  const uid = useUserId();
  const me = d.parents.find((p) => p.id === uid)!;
  return <InboxScreen email={me.email} title="Inbox" />;
}
