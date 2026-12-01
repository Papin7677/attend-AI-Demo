import { RoleTabs } from '@/components/tabs';
import { useData, useUserId } from '@/server/db';

export default function ParentTabs() {
  const d = useData();
  const uid = useUserId();
  const me = d.parents.find((p) => p.id === uid);
  const unread = d.outbox.filter((m) => m.to === me?.email && !m.read).length;
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Inbox', icon: 'inbox', badge: unread },
        { name: 'child', title: 'Attendance', icon: 'calendar' },
        { name: 'privacy', title: 'Data', icon: 'shield' },
      ]}
    />
  );
}
