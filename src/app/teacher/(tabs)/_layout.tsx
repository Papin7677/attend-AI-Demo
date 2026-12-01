import { RoleTabs } from '@/components/tabs';
import { useData, useUserId } from '@/server/db';

export default function TeacherTabs() {
  const d = useData();
  const me = useUserId();
  const review = d.sessions.filter((s) => s.teacherId === me && (s.status === 'review' || s.status === 'queued')).length;
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Today', icon: 'today', badge: review },
        { name: 'records', title: 'Records', icon: 'records' },
        { name: 'classes', title: 'Classes', icon: 'classes' },
        { name: 'account', title: 'Account', icon: 'account' },
      ]}
    />
  );
}
