import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Capture } from '@/components/camera';
import { Icon } from '@/components/icons';
import { Banner, Btn, Screen, Status, Steps, Txt } from '@/components/ui';
import { checkSelfie, ENROL_STEPS, enrolFace, type QualityChecks } from '@/server/api';
import { useData } from '@/server/db';
import { canMatch } from '@/server/matching';
import { usePalette } from '@/theme';

const CHECKS: [keyof QualityChecks, string][] = [
  ['light', 'Enough light'],
  ['sharp', 'Sharp, no blur'],
  ['angle', 'Facing the camera'],
  ['one', 'One face only'],
];

/** Guided selfie enrolment with quality checks (like a bank's ID selfie). The selfie is deleted after the template is made. */
export default function Enrol() {
  const { student: studentId } = useLocalSearchParams<{ student: string }>();
  const p = usePalette();
  const d = useData();
  const [attempt, setAttempt] = useState(0);
  const [checks, setChecks] = useState<QualityChecks | null>(null);
  const [phase, setPhase] = useState<'camera' | 'checking' | 'processing' | 'done'>('camera');
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const st = d.students.find((s) => s.id === studentId);
  if (!st) return <Screen title="Link not valid" back />;
  const c = d.consents[st.id];
  const allowed = c.student === 'yes' && (c.parent === 'yes' || c.parent === 'not-needed');

  if (!allowed && phase !== 'done')
    return (
      <Screen title="Enrol your face" back>
        <Banner tone="warn" title="Consent needed first" body={st.parentId ? 'Both you and your parent need to say yes before you can enrol.' : 'Say yes on the consent page first.'} action={<Btn label="Open the consent page" onPress={() => router.replace(`/consent?student=${st.id}&as=student`)} />} />
      </Screen>
    );
  if (canMatch(d, st.id) && phase === 'camera')
    return (
      <Screen title="Enrol your face" back>
        <Status icon="check" title="You are already enrolled" body="Nothing else to do. You can withdraw any time on the Privacy tab." />
      </Screen>
    );

  async function onCapture(uri: string | undefined, tries: number) {
    setPhase('checking');
    const res = await checkSelfie(tries);
    setChecks(res);
    if (Object.values(res).every(Boolean)) {
      setPhase('processing');
      try {
        await enrolFace(st!.id, uri, setStep);
        setPhase('done');
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Enrolment failed');
        setPhase('camera');
      }
    } else {
      setPhase('camera');
    }
  }

  if (phase === 'processing' || phase === 'done')
    return (
      <Screen title="Enrol your face" back={phase === 'done'} footer={phase === 'done' ? <Btn kind="primary" label="Done" onPress={() => router.replace('/student')} /> : undefined}>
        {phase === 'done' ? <Status icon="check" title="You are enrolled" body="From now on you are counted present from the class photo. A receipt is in your inbox." /> : null}
        <Txt v="small">This is all AttendAI keeps about your face: 128 numbers, encrypted.</Txt>
        <Steps steps={ENROL_STEPS} done={phase === 'done' ? 3 : step} />
      </Screen>
    );

  const failed = checks && !Object.values(checks).every(Boolean);
  return (
    <Screen title="Enrol your face" subtitle="About 60 seconds" back>
      <Capture
        kind="selfie"
        looks={[st.look]}
        dim={!!failed && !checks!.light}
        goodFrame={!!checks && !failed}
        disabled={phase === 'checking'}
        hint={phase === 'checking' ? 'Checking quality…' : failed ? (!checks!.light ? 'Too dark. Face a window or turn on a light, then try again.' : 'Look straight at the camera, then try again.') : 'Fit your face in the oval and look at the camera'}
        onCapture={(uri) => {
          const tries = checks ? attempt + 1 : attempt;
          setAttempt(tries);
          void onCapture(uri, tries);
        }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {CHECKS.map(([k, l]) => (
          <View key={k} style={{ width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: p.surface2, borderRadius: 9, padding: 8 }}>
            {!checks ? (
              <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: p.line }} />
            ) : (
              <Icon name={checks[k] ? 'check' : 'close'} color={checks[k] ? p.ok : p.bad} size={16} weight={2.6} />
            )}
            <Txt v="small">{l}</Txt>
          </View>
        ))}
      </View>
      {err ? <Txt v="small" color={p.bad}>{err}</Txt> : null}
      <Txt v="tiny" muted center>
        Quality is checked on the phone first. Only a good selfie is sent, turned into 128 numbers and deleted.
      </Txt>
    </Screen>
  );
}
