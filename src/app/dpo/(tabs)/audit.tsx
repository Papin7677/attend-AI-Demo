import { useState } from 'react';
import { View } from 'react-native';

import { Btn, Chips, List, Row, Screen, Txt } from '@/components/ui';
import { exportFile } from '@/lib/export';
import { dateTime } from '@/lib/time';
import { auditCsv, logExport } from '@/server/api';
import { useData } from '@/server/db';
import type { AuditEntry } from '@/server/types';

type Filter = 'all' | AuditEntry['category'];

/** Tamper-evident log of every view and change. */
export default function Audit() {
  const d = useData();
  const [f, setF] = useState<Filter>('all');
  const list = d.audit.filter((a) => f === 'all' || a.category === f);
  return (
    <Screen
      title="Audit log"
      subtitle={`${d.audit.length} entries`}
      right={
        <Btn
          small
          label="Export CSV"
          onPress={async () => {
            await exportFile(`audit-${d.school.id}.csv`, auditCsv(d), 'text/csv');
            logExport('audit log (CSV)');
          }}
        />
      }>
      <Chips
        value={f}
        onChange={setF}
        options={[
          { value: 'all', label: 'All' },
          { value: 'attendance', label: 'Attendance' },
          { value: 'consent', label: 'Consent' },
          { value: 'data', label: 'Data' },
          { value: 'security', label: 'Security' },
          { value: 'admin', label: 'Admin' },
          { value: 'licence', label: 'Licence' },
        ]}
      />
      <List>
        {list.slice(0, 120).map((a) => (
          <View key={a.id} style={{ padding: 10, gap: 2 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt v="small" bold style={{ flex: 1 }} numberOfLines={1}>
                {a.actor}
              </Txt>
              <Txt v="tiny" muted>
                {dateTime(a.at)}
              </Txt>
            </Row>
            <Txt v="small" muted>
              {a.action}
            </Txt>
          </View>
        ))}
      </List>
    </Screen>
  );
}
