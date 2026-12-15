import { CameraView, useCameraPermissions } from 'expo-camera';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import Svg, { Ellipse, Rect } from 'react-native-svg';

import { useDemo } from '@/server/db';
import type { Look } from '@/server/types';
import { usePalette } from '@/theme';

import { Icon } from './icons';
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
  /** Other ways to finish, shown when the camera can't be used (or hasn't been allowed yet). */
  fallback?: ReactNode;
  /** Called when the shutter becomes usable or not (camera allowed, or the demo's sample photo). */
  onUsableChange?: (usable: boolean) => void;
  onCapture: (uri: string | undefined) => void;
};

/** Where the camera stands: allowed, not asked yet, blocked (can ask again), off in settings, or failed to start. */
type CamState = 'granted' | 'ask' | 'blocked' | 'off' | 'failed';

const WHY = {
  class: 'AttendAI needs the camera for one class photo. The photo is deleted right after matching.',
  selfie: 'We need your camera for one selfie. Nothing else is recorded.',
};

/** How to turn the camera back on, for the platform the app runs on. */
function settingsGuide(): string {
  if (Platform.OS === 'android') return 'Open Settings → Apps → AttendAI → Permissions → Camera → Allow.';
  if (Platform.OS === 'ios') return 'Open Settings → AttendAI → turn on Camera.';
  return 'Click the camera or lock icon in the address bar, set Camera to Allow, then reload the page. In Safari: Settings for this website → Camera → Allow.';
}

/**
 * Real camera capture (expo-camera) with a framing guide: corners for a class photo, an oval for a selfie.
 * Video mode records up to 10 seconds. The camera is asked for only when the user taps the shutter or
 * "Allow camera", after one sentence on why. When the camera can't be used, it shows what happened and the
 * `fallback` actions; with the demo's sample photo switch on, it captures an illustrated sample instead.
 */
export function Capture({ kind, mode = 'photo', looks, dim, goodFrame, hint, disabled, fallback, onUsableChange, onCapture }: Props) {
  const p = usePalette();
  const demo = useDemo();
  const [perm, requestPerm] = useCameraPermissions();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const cam = useRef<CameraView>(null);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const state: CamState = failed ? 'failed' : perm?.granted ? 'granted' : !perm || perm.status === 'undetermined' ? 'ask' : perm.canAskAgain ? 'blocked' : 'off';
  const useCamera = state === 'granted';
  const sample = demo.samplePhoto;
  const usable = useCamera || sample;
  useEffect(() => onUsableChange?.(usable), [usable, onUsableChange]);

  async function ask(): Promise<boolean> {
    try {
      const r = await requestPerm();
      return r.granted;
    } catch {
      setFailed(true);
      return false;
    }
  }

  async function shoot() {
    if (!useCamera) {
      // Ask first; once allowed, the preview appears and the next tap takes the photo.
      if ((state === 'ask' || state === 'blocked') && (await ask())) return;
      if (sample) onCapture(undefined);
      return;
    }
    if (!cam.current || !ready) return;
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
      setFailed(true);
    }
  }

  const aspect = kind === 'selfie' ? 3 / 4 : 4 / 3;
  const showPanel = !useCamera && !sample;
  const canAsk = state === 'ask' || state === 'blocked';
  const panel = {
    ask: { title: kind === 'class' ? 'Allow the camera for the class photo' : 'Allow the camera for your selfie', body: WHY[kind] },
    blocked: { title: 'Camera blocked', body: kind === 'class' ? "AttendAI can't use the camera. You can still take attendance." : "You said no to the camera. You can allow it, or enrol another way." },
    off: { title: 'Camera access is off', body: settingsGuide() },
    failed: { title: "The camera didn't start", body: kind === 'class' ? 'This device has no working camera, or another app is using it.' : 'This device has no working camera, or another app is using it. Try another device.' },
    granted: { title: '', body: '' },
  }[state];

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
        ) : showPanel ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 }}>
            <Icon name={state === 'ask' ? 'shield' : 'alert'} color="#E2C682" size={30} />
            <Txt bold center color="#fff">
              {panel.title}
            </Txt>
            <Txt v="small" center color="#D5DEE2">
              {panel.body}
            </Txt>
          </View>
        ) : kind === 'class' ? (
          <SampleClassroom looks={looks} />
        ) : (
          <Svg width="100%" height="100%" viewBox="0 0 30 40">
            <Rect width={30} height={40} fill="#6F8792" />
            {looks[0] ? <Person look={looks[0]} x={15} y={17} r={8.5} /> : null}
          </Svg>
        )}
        {dim && !showPanel ? <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)' }} pointerEvents="none" /> : null}
        {showPanel ? null : kind === 'class' ? <Corners /> : <Oval good={!!goodFrame} />}
        {recording ? (
          <View style={{ position: 'absolute', top: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#C0392B', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' }} />
            <Txt v="tiny" color="#fff" bold style={{ fontVariant: ['tabular-nums'] }}>
              REC {secs}s / 10s · pan slowly
            </Txt>
          </View>
        ) : null}
        {hint && !showPanel ? (
          <View style={{ position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: 'rgba(10,20,25,0.75)', borderRadius: 10, padding: 8 }} pointerEvents="none">
            <Txt v="small" color="#fff" center>
              {hint}
            </Txt>
          </View>
        ) : null}
      </View>
      {!useCamera && sample ? (
        <Txt v="tiny" muted center>
          {state === 'off' ? 'Camera access is off in settings. ' : state === 'failed' ? 'No camera available here. ' : state === 'blocked' ? 'Camera blocked. ' : ''}
          {canAsk ? 'Tapping the shutter asks for the camera; if it stays off, the demo ' : 'The demo '}uses a sample {kind === 'class' ? 'class photo' : 'selfie'} instead.
        </Txt>
      ) : null}
      {canAsk ? <Btn small label={state === 'ask' ? 'Allow camera' : 'Try again'} onPress={() => void ask()} /> : null}
      {state === 'off' && Platform.OS !== 'web' ? <Btn small label="Open settings" onPress={() => void Linking.openSettings()} /> : null}
      {useCamera || sample ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={recording ? 'Stop recording' : mode === 'video' ? 'Record 10-second video' : 'Take photo'}
          disabled={disabled || (useCamera && !ready)}
          onPress={() => (recording ? cam.current?.stopRecording() : void shoot())}
          style={{ alignSelf: 'center', width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: p.accent, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
          <View style={{ width: recording ? 28 : 54, height: recording ? 28 : 54, borderRadius: recording ? 6 : 27, backgroundColor: mode === 'video' ? '#C0392B' : p.accent }} />
        </Pressable>
      ) : null}
      {!useCamera && !sample && fallback ? <View style={{ gap: 8 }}>{fallback}</View> : null}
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
