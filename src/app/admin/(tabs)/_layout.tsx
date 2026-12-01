import { RoleTabs } from '@/components/tabs';

export default function AdminTabs() {
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Classes', icon: 'classes' },
        { name: 'enrolment', title: 'Enrolment', icon: 'mail' },
        { name: 'staff', title: 'Staff', icon: 'people' },
        { name: 'account', title: 'Account', icon: 'account' },
      ]}
    />
  );
}
