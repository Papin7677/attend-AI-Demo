import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { Btn, Card, Screen, Txt } from '@/components/ui';
import { TRUST_PACK } from '@/lib/docs';
import { exportFile } from '@/lib/export';
import { logExport, logView } from '@/server/api';
import { now, useData } from '@/server/db';

export default function TrustDoc() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const d = useData();
  const doc = TRUST_PACK.find((x) => x.code === code);
  useEffect(() => {
    if (doc) logView(doc.title);
  }, [doc]);
  if (!doc) return <Screen title="Not found" back />;
  const text = doc.body(d, now());
  return (
    <Screen
      title={doc.title}
      subtitle={doc.meta}
      back
      footer={
        <Btn
          kind="primary"
          label="Download"
          onPress={async () => {
            await exportFile(`${doc.code.toLowerCase()}-${d.school.id}.txt`, text, 'text/plain');
            logExport(doc.title);
          }}
        />
      }>
      <Card>
        <Txt v="small" style={{ fontFamily: 'monospace' }}>
          {text}
        </Txt>
      </Card>
    </Screen>
  );
}
