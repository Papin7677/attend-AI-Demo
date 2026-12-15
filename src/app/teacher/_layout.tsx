import { useState } from 'react';

import { RoleStack } from '@/components/guard';
import { Btn, Screen, Status, Txt } from '@/components/ui';
import { setUpSignInAgain } from '@/server/api';
import { useData, useSession } from '@/server/db';

export default function TeacherLayout() {
  const d = useData();
  const session = useSession();
  const me = session?.role === 'teacher' ? d.staff.find((s) => s.id === session.userId) : undefined;
  if (me?.locked) return <Locked staffId={me.id} />;
  return <RoleStack role="teacher" />;
}

/** After a security incident the account stays locked until the teacher sets up sign-in again. */
function Locked({ staffId }: { staffId: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Screen
      title="Account locked"
      footer={
        <Btn
          kind="primary"
          busy={busy}
          label="Set up sign-in again"
          onPress={async () => {
            setBusy(true);
            await setUpSignInAgain(staffId);
            setBusy(false);
          }}
        />
      }>
      <Status icon="shield" tone="bad" title="Your account was locked after a suspicious sign-in" body="Set up sign-in again with your school account: a new password and a new MFA method. Your attendance records are safe." />
      <Txt v="tiny" muted>
        Demo: this simulates the Microsoft or Google sign-in and MFA setup in one step.
      </Txt>
    </Screen>
  );
}
