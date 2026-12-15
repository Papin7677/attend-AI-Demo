import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Banner, Btn, Card, List, ListRow, Pill, Row, Screen, Segmented, Txt } from '@/components/ui';
import { Icon } from '@/components/icons';
import { NOTICE } from '@/lib/notice';
import { answerConsent } from '@/server/api';
import { useData } from '@/server/db';
import { canMatch } from '@/server/matching';
import type { Lang } from '@/server/types';
import { usePalette } from '@/theme';

const ANSWER: Record<string, { label: string; tone: 'ok' | 'off' | 'warn' | 'acc' }> = {
  yes: { label: 'Yes', tone: 'ok' },
  no: { label: 'No', tone: 'off' },
  pending: { label: 'Not decided', tone: 'warn' },
  'not-needed': { label: 'Not needed (18+)', tone: 'acc' },
};

/** The consent page a student or parent opens from the e-mail link. */
export default function Consent() {
  const { student: studentId, as } = useLocalSearchParams<{ student: string; as: 'student' | 'parent' }>();
  const p = usePalette();
  const d = useData();
  const [lang, setLang] = useState<Lang>('en');
  const [explain, setExplain] = useState(false);
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null);
  const [err, setErr] = useState('');
  const st = d.students.find((s) => s.id === studentId);
  if (!st) return <Screen title="Link not valid" back />;
  const c = d.consents[st.id];
  const who = as === 'parent' ? 'parent' : 'student';
  const mine = who === 'student' ? c.student : c.parent;
  const t = NOTICE[lang];
  const cls = d.classes.find((x) => x.id === st.classId)!;

  async function answer(a: 'yes' | 'no') {
    setBusy(a);
    setErr('');
    try {
      await answerConsent(st!.id, who, a, lang);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save');
    }
    setBusy(null);
  }

  const complete = canMatch(d, st.id);
  const bothYes = c.student === 'yes' && (c.parent === 'yes' || c.parent === 'not-needed');

  return (
    <Screen title={who === 'parent' ? `Decision for ${st.first}` : 'Your decision'} subtitle={`${d.school.name} · ${cls.name}`} back>
      <Segmented value={lang} onChange={setLang} options={[{ value: 'cs', label: 'Čeština' }, { value: 'sk', label: 'Slovenčina' }, { value: 'en', label: 'English' }]} />
      <Txt v="h2">{t.title}</Txt>
      <Txt v="small">{t.intro}</Txt>
      <List>
        {t.items.map(([k, title, body]) => (
          <View key={k} style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
            <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: p.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              {k === '✓' ? (
                <Icon name="check" color={p.accent} size={18} weight={2.4} />
              ) : (
                <Txt v="tiny" color={p.accent} bold>
                  {k === '3.B' ? cls.name : k}
                </Txt>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="small" bold>
                {title}
              </Txt>
              <Txt v="small" muted>
                {body}
              </Txt>
            </View>
          </View>
        ))}
      </List>
      <Btn kind="ghost" label={explain ? 'Hide the 1-minute explainer' : 'Read the 1-minute explainer'} onPress={() => setExplain((x) => !x)} />
      {explain ? (
        <Card>
          <Txt v="small">{t.explainer}</Txt>
        </Card>
      ) : null}
      <Txt v="small">{t.free}</Txt>
      {st.parentId ? <Txt v="tiny" muted>{t.parentNote}</Txt> : null}

      <List>
        <ListRow title={`${st.first} (student)`} right={<Pill label={ANSWER[c.student].label} tone={ANSWER[c.student].tone} />} />
        <ListRow title="Parent" right={<Pill label={ANSWER[c.parent].label} tone={ANSWER[c.parent].tone} />} />
      </List>

      {mine === 'pending' ? (
        <Row>
          <Btn label={t.yes} busy={busy === 'yes'} onPress={() => answer('yes')} style={{ flex: 1 }} />
          <Btn label={t.no} busy={busy === 'no'} onPress={() => answer('no')} style={{ flex: 1 }} />
        </Row>
      ) : (
        <>
          {mine === 'no' ? (
            <Banner tone="off" title="Saved: no face data" body={`${st.first} is marked by the teacher by hand. No effect on grades or treatment.`} />
          ) : complete ? (
            <Banner tone="ok" title="Enrolled" body={`${st.first} is counted present from the class photo. The teacher confirms every list.`} />
          ) : bothYes ? (
            <Banner
              tone="ok"
              title="Everyone said yes"
              body={who === 'student' ? 'Last step: a 1-minute guided selfie.' : `${st.first} got an e-mail with the link to enrol.`}
              action={who === 'student' ? <Btn kind="primary" label="Enrol my face now" onPress={() => router.push(`/enrol?student=${st.id}`)} /> : undefined}
            />
          ) : (
            <Banner tone="acc" title="Saved: yes" body={who === 'student' ? 'Waiting for your parent, who has their own link. We will e-mail you when you can enrol.' : `Waiting for ${st.first}'s own answer.`} />
          )}
          <Row>
            {mine === 'yes' ? <Btn small label="Change to no" onPress={() => answer('no')} /> : <Btn small label="Change to yes" onPress={() => answer('yes')} />}
          </Row>
        </>
      )}
      {err ? <Txt v="small" color={p.bad}>{err}</Txt> : null}
      <Txt v="tiny" muted>
        Both buttons look the same on purpose. The school pays the same whatever share of students says yes, so nobody has a reason to push you.
      </Txt>
    </Screen>
  );
}
