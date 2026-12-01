import { RoleTabs } from '@/components/tabs';
import { useData, useUserId } from '@/server/db';

export default function StudentTabs() {
  const d = useData();
  const uid = useUserId();
  const me = d.students.find((s) => s.id === uid);
  const unread = d.outbox.filter((m) => m.to === me?.email && !m.read).length;
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Inbox', icon: 'inbox', badge: unread },
        { name: 'attendance', title: 'Attendance', icon: 'calendar' },
        { name: 'privacy', title: 'My data', icon: 'shield' },
      ]}
    />
  );
}
