import { RoleTabs } from '@/components/tabs';
import { useData } from '@/server/db';

export default function DirectorTabs() {
  const d = useData();
  const toSign = d.dpia.status === 'approved' && d.licence.renewal && !d.licence.renewal.signedAt ? 1 : 0;
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Overview', icon: 'chart' },
        { name: 'licence', title: 'Licence', icon: 'euro', badge: toSign },
        { name: 'reports', title: 'Reports', icon: 'records' },
        { name: 'account', title: 'Account', icon: 'account' },
      ]}
    />
  );
}
