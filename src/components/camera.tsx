import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Ellipse, Rect } from 'react-native-svg';

import type { Look } from '@/server/types';
import { usePalette } from '@/theme';

import { Person, SampleClassroom } from './people';
import { Btn, Txt } from './ui';

type Props = {
  kind: 'class' | 'selfie';
  mode?: 'photo' | 'video';
  /** Looks used for the illustrated stand-in when there is no camera. */
  looks: Look[];
  dim?: boolean;
  goodFrame?: boolean;
  hint?: string;
  disabled?: boolean;
  onCapture: (uri: string | undefined) => void;
};

/**
 * Real camera capture (expo-camera) with a framing guide: corners for a class photo, an oval for a selfie.
 * Video mode records up to 10 seconds. Without a camera (web, emulator without one, permission denied),
 * it shows an illustrated scene and captures a sample instead, so every flow still works.
 */
export function Capture({ kind, mode = 'photo', looks, dim, goodFrame, hint, disabled, onCapture }: Props) {
  const p = usePalette();
  const [perm, requestPerm] = useCameraPermissions();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const cam = useRef<CameraView>(null);

  useEffect(() => {
    if (perm && !perm.granted && perm.canAskAgain) void requestPerm();
  }, [perm, requestPerm]);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const useCamera = perm?.granted && !failed;

  async function shoot() {
    if (!useCamera || !cam.current || !ready) {
      onCapture(undefined);
      return;
    }
    try {
      if (mode === 'video') {
        setSecs(0);
        setRecording(true);
        const res = await cam.current.recordAsync({ maxDuration: 10 });
        setRecording(false);
        onCapture(res?.uri);
      } else {
        const pic = await cam.current.takePictureAsync({ quality: 0.6, skipProcessing: true });
        onCapture(pic?.uri);
      }
    } catch {
      setRecording(false);
      onCapture(undefined);
    }
  }

  const aspect = kind === 'selfie' ? 3 / 4 : 4 / 3;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ width: '100%', maxWidth: kind === 'selfie' ? 420 : 720, alignSelf: 'center', aspectRatio: aspect, borderRadius: 16, overflow: 'hidden', backgroundColor: '#1d2a30' }}>
        {useCamera ? (
          <CameraView
            ref={cam}
            style={{ flex: 1 }}
            facing={kind === 'selfie' ? 'front' : 'back'}
            mode={mode === 'video' ? 'video' : 'picture'}
            mute
            onCameraReady={() => setReady(true)}
            onMountError={() => setFailed(true)}
          />
        ) : kind === 'class' ? (
          <SampleClassroom looks={looks} />
        ) : (
          <Svg width="100%" height="100%" viewBox="0 0 30 40">
            <Rect width={30} height={40} fill="#6F8792" />
            {looks[0] ? <Person look={looks[0]} x={15} y={17} r={8.5} /> : null}
          </Svg>
        )}
        {dim ? <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)' }} pointerEvents="none" /> : null}
        {kind === 'class' ? <Corners /> : <Oval good={!!goodFrame} />}
        {recording ? (
          <View style={{ position: 'absolute', top: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#C0392B', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' }} />
            <Txt v="tiny" color="#fff" bold style={{ fontVariant: ['tabular-nums'] }}>
              REC {secs}s / 10s · pan slowly
            </Txt>
          </View>
        ) : null}
        {hint ? (
          <View style={{ position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: 'rgba(10,20,25,0.75)', borderRadius: 10, padding: 8 }} pointerEvents="none">
            <Txt v="small" color="#fff" center>
              {hint}
            </Txt>
          </View>
        ) : null}
      </View>
      {!useCamera ? (
        <Txt v="tiny" muted center>
          {perm && !perm.granted && !perm.canAskAgain ? 'Camera access is off in system settings. ' : 'No camera available here. '}
          Capturing uses a sample {kind === 'class' ? 'class photo' : 'selfie'} instead.
        </Txt>
      ) : null}
      {perm && !perm.granted && perm.canAskAgain ? <Btn small label="Allow camera" onPress={() => void requestPerm()} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={recording ? 'Stop recording' : mode === 'video' ? 'Record 10-second video' : 'Take photo'}
        disabled={disabled || (useCamera && !ready)}
        onPress={() => (recording ? cam.current?.stopRecording() : void shoot())}
        style={{ alignSelf: 'center', width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: p.accent, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
        <View style={{ width: recording ? 28 : 54, height: recording ? 28 : 54, borderRadius: recording ? 6 : 27, backgroundColor: mode === 'video' ? '#C0392B' : p.accent }} />
      </Pressable>
    </View>
  );
}

function Corners() {
  const c = { position: 'absolute' as const, width: 24, height: 24, borderColor: '#fff' };
  return (
    <>
      <View pointerEvents="none" style={[c, { top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 6 }]} />
      <View pointerEvents="none" style={[c, { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 6 }]} />
      <View pointerEvents="none" style={[c, { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 6 }]} />
      <View pointerEvents="none" style={[c, { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 6 }]} />
    </>
  );
}

function Oval({ good }: { good: boolean }) {
  return (
    <View style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 30 40">
        <Ellipse cx={15} cy={17.5} rx={8.8} ry={11.5} fill="none" stroke={good ? '#E2C682' : '#fff'} strokeWidth={0.5} strokeDasharray={good ? undefined : '1.2 0.8'} />
      </Svg>
    </View>
  );
}
