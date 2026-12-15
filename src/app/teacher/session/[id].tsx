import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { Icon, type IconName } from '@/components/icons';
import { Avatar, Mount, SampleClassroom, UnknownFaceIcon } from '@/components/people';
import { Banner, Btn, Card, List, ListRow, Pill, Row, Screen, Section, Status, Steps, Txt } from '@/components/ui';
import { exportFile } from '@/lib/export';
import { methodLabel } from '@/lib/lesson';
import { dateLabelFromYmd, hm, ymd } from '@/lib/time';
import {
  assignFace,
  clearReadyNotice,
  confirmSession,
  discardSession,
  MATCH_STEPS,
  markCsvExported,
  markQueuedByHand,
  openQr,
  QUEUE_EXPIRY_MS,
  SERVER_GIVE_UP_MS,
  SLOW_NOTICE_MS,
  sessionCsv,
  setAllUndecided,
  setMark,
} from '@/server/api';
import { useData, useDemo, useNow } from '@/server/db';
import { MATCH_THRESHOLD, rosterOf } from '@/server/matching';
import { useMatchProgress } from '@/server/progress';
import type { AttendanceSession, Student } from '@/server/types';
import { tabular, usePalette } from '@/theme';

const MANUAL_WHY: Record<NonNullable<AttendanceSession['manualReason']>, string> = {
  chosen: 'marked by hand',
  camera: 'by hand · camera unavailable',
  paused: 'by hand · matching paused',
  server: 'by hand · server did not respond',
  expired: 'by hand · photo expired offline',
  failed: 'by hand · matching failed',
};

type Sheet = { kind: 'unsure'; studentId: string } | { kind: 'face'; faceId: string } | { kind: 'edit'; studentId: string } | null;

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useData();
  const s = d.sessions.find((x) => x.id === id);
  if (!s) return <Screen title="Record not found" back />;
  const lesson = d.lessons.find((l) => l.id === s.lessonId)!;
  const cls = d.classes.find((c) => c.id === s.classId)!;
  const title = `${cls.name} ${lesson.subject}`;
  const subtitle = `${dateLabelFromYmd(s.date)} · ${lesson.start} · ${s.mode === 'manual' ? MANUAL_WHY[s.manualReason ?? 'chosen'] + (s.qr ? ' and class QR' : '') : s.mode === 'video' ? '10-second video' : '1 photo'}`;

  if (s.status === 'matching') return <Matching s={s} title={title} subtitle={subtitle} />;
  if (s.status === 'queued') return <Queued s={s} title={title} subtitle={subtitle} />;
  if (s.status === 'review') return <Review s={s} title={title} subtitle={subtitle} />;
  return <Confirmed s={s} title={title} subtitle={subtitle} />;
}

function Matching({ s, title, subtitle }: { s: AttendanceSession; title: string; subtitle: string }) {
  const d = useData();
  const t = useNow(1000);
  const step = useMatchProgress((x) => x[s.id] ?? 0);
  const slow = t - (s.capturedAt ?? s.startedAt) > SLOW_NOTICE_MS;
  return (
    <Screen title={title} subtitle={subtitle} back>
      {slow ? (
        <Banner
          tone="warn"
          title="Matching is taking longer than usual"
          body="Start teaching; we'll let you know on Today when the list is ready. Or mark the class by hand now."
          action={
            <Row>
              <Btn small kind="primary" label="Back to Today" onPress={() => router.replace('/teacher')} />
              <Btn small label="Mark by hand" onPress={() => markQueuedByHand(s.id)} />
            </Row>
          }
        />
      ) : null}
      <View style={{ aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', opacity: step >= 3 ? 0.25 : 1 }}>
        <SampleClassroom looks={rosterOf(d, s.classId).map((x) => x.look)} />
      </View>
      <Steps steps={MATCH_STEPS} done={step} />
      <Txt v="tiny" muted>
        Faces are compared only with the {d.classes.find((c) => c.id === s.classId)!.name} roster. Students who did not opt in are skipped and never compared. No third-party face API.
      </Txt>
    </Screen>
  );
}

function Queued({ s, title, subtitle }: { s: AttendanceSession; title: string; subtitle: string }) {
  const demo = useDemo();
  const d = useData();
  const t = useNow(5000);
  const q = d.queue.find((x) => x.sessionId === s.id);
  const server = q?.reason === 'server';
  const captured = s.capturedAt ?? s.startedAt;
  const limit = captured + (server ? SERVER_GIVE_UP_MS : QUEUE_EXPIRY_MS);
  return (
    <Screen
      title={title}
      subtitle={subtitle}
      back
      footer={
        <>
          <Btn kind="primary" label="Mark by hand instead" onPress={() => markQueuedByHand(s.id)} />
          <Btn
            kind="danger"
            label="Discard capture"
            onPress={() => {
              discardSession(s.id);
              router.back();
            }}
          />
        </>
      }>
      {server ? (
        <Status icon="queue" tone="warn" title="AttendAI isn't responding" body="It's not your Wi-Fi: our server didn't answer. The capture is kept encrypted on this phone and retried automatically. You can keep teaching." />
      ) : (
        <Status icon="queue" tone="warn" title="Saved on this phone" body="No connection. The capture is encrypted and queued on the device. It is matched and then deleted as soon as Wi-Fi is back. You can keep teaching." />
      )}
      <Card>
        <Row>
          <Pill label={server ? 'Retrying' : 'Queued'} tone="warn" />
          <Txt v="small" style={{ flex: 1 }}>
            Captured at {hm(captured)}
            {server && q ? ` · attempt ${q.attempts}, next try ${q.nextAt <= t ? 'now' : `at ${hm(q.nextAt)}`}` : ''}
          </Txt>
        </Row>
        <Txt v="tiny" muted>
          {server ? `If the server still doesn't answer by ${hm(limit)}, the photo is deleted and you mark this lesson by hand.` : `If there is still no connection by ${dateLabelFromYmd(ymd(limit))} ${hm(limit)}, the photo is deleted unmatched and you mark this lesson by hand.`}
        </Txt>
      </Card>
      <Txt v="tiny" muted center>
        {!demo.online ? 'Matching starts by itself when the connection is back.' : server ? 'Retries run in the background.' : 'Back online: matching starts in a moment.'} Marking by hand now deletes the photo without matching it.
      </Txt>
    </Screen>
  );
}

function Review({ s, title, subtitle }: { s: AttendanceSession; title: string; subtitle: string }) {
  const p = usePalette();
  const d = useData();
  const { width } = useWindowDimensions();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const roster = rosterOf(d, s.classId);
  const mk = (sid: string) => s.marks[sid];
  const order = { unsure: 0, optout: 1, notseen: 2, matched: 3 } as const;
  const sorted = [...roster].sort((a, b) => (order[mk(a.id)?.proposal ?? 'optout'] - order[mk(b.id)?.proposal ?? 'optout']) || a.last.localeCompare(b.last));
  const undecided = roster.filter((x) => mk(x.id)?.present == null).length;
  const facesOpen = s.unknownFaces.filter((f) => !f.assignedTo && !f.dismissed);
  const count = (k: string) => roster.filter((x) => mk(x.id)?.proposal === k).length;
  const presentN = roster.filter((x) => mk(x.id)?.present).length;
  const manual = s.mode === 'manual';
  const qrOpen = !!s.qr && !s.qr.closedAt;
  const qrCount = roster.filter((x) => mk(x.id)?.method === 'qr').length;

  useEffect(() => clearReadyNotice(s.id), [s.id]);

  async function confirm() {
    setBusy(true);
    setErr('');
    try {
      await confirmSession(s.id);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save');
    }
    setBusy(false);
  }

  return (
    <Screen
      title={`Review ${title}`}
      subtitle={subtitle}
      back
      footer={
        <>
          {err ? <Txt v="small" color={p.bad}>{err}</Txt> : null}
          <Btn kind="primary" busy={busy} disabled={undecided > 0} label={undecided ? `${undecided} left to check` : `Confirm · ${presentN} present, ${roster.length - presentN} absent`} onPress={confirm} />
        </>
      }
      overlay={<ReviewSheet s={s} sheet={sheet} close={() => setSheet(null)} />}>
      {s.note ? <Banner tone="warn" title="Marking by hand" body={s.note} /> : null}
      {manual ? (
        qrOpen ? (
          <Banner tone="acc" title={`Class QR open · ${qrCount} checked in`} action={<Btn small label="Show the code" onPress={() => router.push(`/teacher/qr/${s.id}`)} style={{ alignSelf: 'flex-start' }} />} />
        ) : (
          <Row>
            <Btn
              small
              label={s.qr ? `Reopen class QR (${qrCount} checked in)` : 'Show class QR code'}
              onPress={() => {
                openQr(s.id);
                router.push(`/teacher/qr/${s.id}`);
              }}
            />
          </Row>
        )
      ) : null}
      {!manual ? (
        <>
          <Row gap={18} style={{ flexWrap: 'wrap', paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: p.line }}>
            <Summary n={count('matched')} label="matched" icon="check" />
            <Summary n={count('unsure')} label="unsure" icon="clock" strong />
            <Summary n={count('optout')} label="by hand" icon="minus" />
            <Summary n={count('notseen')} label="not seen" icon="close" />
          </Row>
          <Txt v="small" muted>
            {s.facesDetected ?? 0} faces found. Photo deleted at {hm(s.photoDeletedAt ?? s.startedAt)}. Nothing is saved until you confirm.
          </Txt>
        </>
      ) : (
        <Card>
          <Txt v="small">Mark each student present or absent, or mark everyone who is left in one go.</Txt>
          <Row>
            <Btn small label="Everyone left is present" onPress={() => setAllUndecided(s.id, true)} />
          </Row>
        </Card>
      )}

      {facesOpen.length ? (
        <Section title={`Faces not matched (${facesOpen.length}) · tap to tag`}>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {facesOpen.map((f) => (
              <Pressable key={f.id} accessibilityRole="button" accessibilityLabel="Tag unknown face" onPress={() => setSheet({ kind: 'face', faceId: f.id })} style={{ alignItems: 'center', gap: 4, padding: 8, borderRadius: 12, borderWidth: 1.5, borderColor: p.warn, backgroundColor: p.warnSoft, width: width >= 760 ? '15.6%' : '23.5%' }}>
                <UnknownFaceIcon />
                <Txt v="tiny" color={p.warn} bold>
                  Who is this?
                </Txt>
              </Pressable>
            ))}
          </Row>
        </Section>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, rowGap: 4, backgroundColor: p.shell, borderRadius: 16, padding: 10 }}>
        {sorted.map((st) => (
          <Tile
            key={st.id}
            student={st}
            s={s}
            onPress={() => {
              const m = mk(st.id);
              if (m?.proposal === 'unsure' && m.present == null) setSheet({ kind: 'unsure', studentId: st.id });
              else if (m?.proposal === 'optout' || manual) return;
              else setMark(s.id, st.id, !m?.present);
            }}
          />
        ))}
      </View>
      <Txt v="tiny" muted>
        Tap a face to switch present/absent. Students marked by hand get present and absent buttons on the same screen, so nobody is treated differently.
      </Txt>
    </Screen>
  );
}

function ReviewSheet({ s, sheet, close }: { s: AttendanceSession; sheet: Sheet; close: () => void }) {
  const p = usePalette();
  const d = useData();
  if (!sheet) return null;
  const roster = rosterOf(d, s.classId);
  let body = null;
  if (sheet.kind === 'unsure') {
    const st = roster.find((x) => x.id === sheet.studentId)!;
    const m = s.marks[st.id];
    body = (
      <>
        <Txt v="h3">Unsure match</Txt>
        <View style={{ alignSelf: 'center' }}>
          <Avatar look={st.look} size={88} />
        </View>
        <Txt center>
          Best guess: <Txt bold>{st.first} {st.last}</Txt> · {Math.round((m.confidence ?? 0) * 100)} %
        </Txt>
        <Txt v="small" muted center>
          Below the {Math.round(MATCH_THRESHOLD * 100)} % threshold: the face was turned away or partly covered. Is {st.first} in the room?
        </Txt>
        <Btn kind="primary" label={`Yes, ${st.first} is here`} onPress={() => { setMark(s.id, st.id, true); close(); }} />
        <Btn label={`No, mark ${st.first} absent`} onPress={() => { setMark(s.id, st.id, false); close(); }} />
      </>
    );
  }
  if (sheet.kind === 'face') {
    const candidates = roster.filter((x) => !s.marks[x.id]?.present);
    body = (
      <>
        <Txt v="h3">Face found but not matched</Txt>
        <Row gap={12}>
          <UnknownFaceIcon size={56} />
          <Txt v="small" muted style={{ flex: 1 }}>
            Low-quality face (looking down or in shadow). Pick the student it belongs to. The photo itself is already deleted.
          </Txt>
        </Row>
        <ScrollView style={{ maxHeight: 320 }}>
          <List>
            {candidates.map((st) => (
              <ListRow key={st.id} left={<Avatar look={st.look} size={32} />} title={`${st.first} ${st.last}`} subtitle={methodLabel(s.marks[st.id])} onPress={() => { assignFace(s.id, sheet.faceId, st.id); close(); }} />
            ))}
          </List>
        </ScrollView>
        <Btn label="Not a student of this class" onPress={() => { assignFace(s.id, sheet.faceId, null); close(); }} />
      </>
    );
  }
  if (sheet.kind === 'edit') {
    const st = roster.find((x) => x.id === sheet.studentId)!;
    body = (
      <>
        <Row gap={12}>
          <Avatar look={st.look} size={48} />
          <View style={{ flex: 1 }}>
            <Txt v="h3">{st.first} {st.last}</Txt>
            <Txt v="small" muted>{methodLabel(s.marks[st.id])}</Txt>
          </View>
        </Row>
        <Txt v="small" muted>Changes to a confirmed record are audit-logged and re-sent to {d.school.sis}.</Txt>
        <Btn kind="primary" label="Present" onPress={() => { setMark(s.id, st.id, true, 'teacher'); close(); }} />
        <Btn label="Late arrival" onPress={() => { setMark(s.id, st.id, true, 'late'); close(); }} />
        <Btn kind="danger" label="Absent" onPress={() => { setMark(s.id, st.id, false, 'teacher'); close(); }} />
      </>
    );
  }
  return (
    <Modal transparent visible animationType="slide" onRequestClose={close}>
      <Pressable style={{ flex: 1, backgroundColor: p.scrim, justifyContent: 'flex-end' }} onPress={close}>
        <Pressable style={{ backgroundColor: p.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 32, gap: 12 }}>
          {body}
          <Btn kind="ghost" label="Cancel" onPress={close} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Confirmed({ s, title, subtitle }: { s: AttendanceSession; title: string; subtitle: string }) {
  const p = usePalette();
  const d = useData();
  const [sheet, setSheet] = useState<Sheet>(null);
  const roster = rosterOf(d, s.classId);
  const present = roster.filter((x) => s.marks[x.id]?.present);
  const absent = roster.filter((x) => !s.marks[x.id]?.present);
  const premium = d.licence.plan === 'premium';
  const secs = (s.durationMs ?? 0) / 1000;

  return (
    <Screen title={title} subtitle={subtitle} back overlay={<ReviewSheet s={s} sheet={sheet} close={() => setSheet(null)} />}>
      <Status
        icon="check"
        title={`${present.length} present · ${absent.length} absent`}
        body={s.mode === 'manual' ? `Marked by hand in ${secs.toFixed(0)} s` : `Photo to confirmed list: ${secs.toFixed(1)} s (target under 10 s)`}
      />
      <List>
        <ListRow title="Attendance record saved" subtitle={`Confirmed ${hm(s.confirmedAt!)} · tamper-evident audit log${s.editedAfterConfirm ? ' · edited after confirming' : ''}`} right={<Pill label="Saved" tone="ok" />} />
        {premium ? (
          <ListRow title={`${d.school.sis} class book`} subtitle={s.sync.status === 'sent' ? `Live API sync at ${hm(s.sync.at!)} · parents of absent students notified` : 'Sending…'} right={<Pill label={s.sync.status === 'sent' ? 'Sent' : 'Sending…'} tone={s.sync.status === 'sent' ? 'ok' : 'acc'} />} />
        ) : (
          <ListRow
            title={`${d.school.sis} class book`}
            subtitle={s.sync.status === 'csv' || s.sync.status === 'sent' ? `Exported at ${hm(s.sync.at!)}` : 'Standard plan: export a CSV and import it into the class book'}
            right={
              <Btn
                small
                kind={s.sync.status === 'csv' ? 'default' : 'primary'}
                label={s.sync.status === 'csv' ? 'Export again' : 'Export CSV'}
                onPress={async () => {
                  await exportFile(`attendance-${s.classId}-${s.date}.csv`, sessionCsv(d, s), 'text/csv');
                  markCsvExported(s.id);
                }}
              />
            }
          />
        )}
      </List>
      {s.unknownFaces.some((f) => f.assignedTo) ? <Txt v="tiny" muted>{s.unknownFaces.filter((f) => f.assignedTo).length} unmatched face(s) tagged by you. Corrections feed the school accuracy report.</Txt> : null}

      <Section title={`Absent (${absent.length}) · tap to add a late arrival`}>
        <List>
          {absent.length ? absent.map((st) => <StudentRow key={st.id} st={st} s={s} onPress={() => setSheet({ kind: 'edit', studentId: st.id })} />) : <ListRow title="Nobody is absent" />}
        </List>
      </Section>
      <Section title={`Present (${present.length})`}>
        <List>{present.map((st) => <StudentRow key={st.id} st={st} s={s} onPress={() => setSheet({ kind: 'edit', studentId: st.id })} />)}</List>
      </Section>
      <Txt v="tiny" muted color={p.muted}>Tap a student to correct the record.</Txt>
    </Screen>
  );
}

function StudentRow({ st, s, onPress }: { st: Student; s: AttendanceSession; onPress: () => void }) {
  const m = s.marks[st.id];
  return <ListRow left={<Avatar look={st.look} size={32} dim={!m?.present} />} title={`${st.first} ${st.last}`} subtitle={methodLabel(m)} right={m?.edited ? <Pill label="edited" tone="off" /> : undefined} onPress={onPress} />;
}

/** One count in the review summary line: icon, number, word. No tinted blocks. */
function Summary({ n, label, icon, strong }: { n: number; label: string; icon: IconName; strong?: boolean }) {
  const p = usePalette();
  const c = strong && n ? p.ink : p.muted;
  return (
    <Row gap={5}>
      <Icon name={icon} color={c} size={15} weight={2.2} />
      <Txt v="small" color={p.ink} bold style={{ ...tabular }}>
        {n}
      </Txt>
      <Txt v="small" color={c} bold={strong && n > 0}>
        {label}
      </Txt>
    </Row>
  );
}

/** One mount on the review tablo. State is told in words under the face, never by a coloured box. */
function Tile({ student, s, onPress }: { student: Student; s: AttendanceSession; onPress: () => void }) {
  const p = usePalette();
  const { width } = useWindowDimensions();
  const m = s.marks[student.id];
  const proposal = m?.proposal ?? 'optout';
  const manual = s.mode === 'manual';
  let label = '';
  let icon: IconName | null = null;
  let fg = p.shellInk;
  let ring = p.gilt;
  let dashed = false;
  let raised = false;
  if (proposal === 'matched') label = m.present ? `${Math.round((m.confidence ?? 0) * 100)} %` : 'Absent';
  if (proposal === 'notseen') label = m.present ? 'Tagged' : 'Not seen';
  if (proposal === 'unsure') label = m.present == null ? 'Check' : m.present ? 'Confirmed' : 'Absent';
  if (proposal !== 'optout' && m?.present) [icon, fg] = ['check', p.gilt];
  if (m?.present === false) [icon, fg, ring] = ['close', p.shellMuted, p.shellMuted];
  if (proposal === 'unsure' && m.present == null) [icon, fg, ring, dashed, raised] = ['clock', p.shellInk, p.shellInk, true, true];
  const ticks = proposal === 'optout' || manual;
  if (ticks) [ring, dashed] = [p.shellMuted, true];

  const body = (
    <>
      {m?.edited ? <Txt v="tiny" color={p.shellMuted} style={{ position: 'absolute', top: 2, right: 4, fontSize: 9 }}>edited</Txt> : null}
      <Mount look={student.look} width={40} dim={m?.present === false} ring={ring} dashed={dashed} />
      <Txt v="tiny" color={p.shellInk} numberOfLines={1} style={{ fontWeight: '500' }}>
        {student.first} {student.last[0]}.
      </Txt>
      {ticks ? (
        <Row gap={4}>
          <Tick on={m?.present === true} icon="check" color={p.gilt} onPress={() => setMark(s.id, student.id, true)} a11y={`${student.first} present`} />
          <Tick on={m?.present === false} icon="close" color={p.shellMuted} onPress={() => setMark(s.id, student.id, false)} a11y={`${student.first} absent`} />
        </Row>
      ) : (
        <Row gap={2}>
          {icon ? <Icon name={icon} color={fg} size={11} weight={3} /> : null}
          <Txt v="tiny" color={fg} style={{ ...tabular, fontSize: 10.5, fontWeight: '700' }}>
            {label}
          </Txt>
        </Row>
      )}
    </>
  );
  const style = { width: width >= 760 ? ('15.6%' as const) : ('23.5%' as const), borderRadius: 12, paddingVertical: 8, paddingHorizontal: 3, alignItems: 'center' as const, gap: 4, backgroundColor: raised ? p.shellRaised : 'transparent' };
  if (ticks) return <View style={style}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${student.first} ${student.last}: ${label}`} onPress={onPress} style={({ pressed }) => [style, pressed && { backgroundColor: p.shellRaised }]}>
      {body}
    </Pressable>
  );
}

function Tick({ on, icon, color, onPress, a11y }: { on: boolean; icon: IconName; color: string; onPress: () => void; a11y: string }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ selected: on }} onPress={onPress} hitSlop={4} style={{ borderWidth: 1, borderColor: on ? color : p.shellMuted, backgroundColor: on ? color : p.shellRaised, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 }}>
      <Icon name={icon} color={on ? p.giltInk : p.shellInk} size={13} weight={2.6} />
    </Pressable>
  );
}
