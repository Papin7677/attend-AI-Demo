import { RoleTabs } from '@/components/tabs';
import { useData } from '@/server/db';

export default function DpoTabs() {
  const d = useData();
  const openDsr = d.dsr.filter((r) => r.status === 'open').length;
  const openInc = d.incidents.filter((i) => i.status === 'open').length;
  const openChecks = d.dpia.status === 'draft' ? Object.values(d.dpia.checks).filter((x) => !x).length : 0;
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Overview', icon: 'shield', badge: openInc },
        { name: 'compliance', title: 'DPIA', icon: 'doc', badge: openChecks },
        { name: 'monitoring', title: 'Monitoring', icon: 'chart' },
        { name: 'requests', title: 'Requests', icon: 'list', badge: openDsr },
        { name: 'audit', title: 'Audit', icon: 'records' },
      ]}
    />
  );
}
