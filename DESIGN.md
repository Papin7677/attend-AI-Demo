---
name: AttendAI
description: Attendance from one classroom photo, shown as a maturitní tablo of faces on an aubergine board.
colors:
  board-aubergine: "#3B1F2B"
  board-raised: "#4C2B3A"
  board-ink: "#F6EFF2"
  board-muted: "#BFA8B2"
  gilt: "#C9A55A"
  gilt-ink: "#2A1520"
  accent-soft: "#EFE7EA"
  accent-mid: "#A88D99"
  paper: "#F6F4F0"
  sheet: "#FFFFFF"
  sheet-sunk: "#F0ECE7"
  ink: "#1E1A1D"
  muted-ink: "#6A5F65"
  hairline: "#E3DDD8"
  decision-soft: "#ECE7E3"
  inactive-soft: "#EAE5E1"
  urgent-red: "#B23A3A"
  urgent-soft: "#F7E4E2"
typography:
  board-display:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.6px"
  headline:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.3px"
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.2px"
  title-small:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.2
  section:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "21px"
  body-small:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: "19px"
  caption:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: "15px"
  status-label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    fontFeature: "tnum"
  figure:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    fontFeature: "tnum"
rounded:
  tick: "6px"
  nav-item: "8px"
  button-small: "9px"
  field: "10px"
  button: "12px"
  list: "12px"
  card: "14px"
  board: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  card: "14px"
  gutter: "16px"
  board: "20px"
components:
  button-primary:
    backgroundColor: "{colors.board-aubergine}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  button-gilt:
    backgroundColor: "{colors.gilt}"
    textColor: "{colors.gilt-ink}"
    rounded: "{rounded.button}"
    padding: "12px 22px"
  button-default:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  button-danger:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.urgent-red}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  button-ghost:
    textColor: "{colors.board-aubergine}"
    rounded: "{rounded.button-small}"
    padding: "6px 10px"
  button-disabled:
    backgroundColor: "{colors.sheet-sunk}"
    textColor: "{colors.muted-ink}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  board-plate:
    backgroundColor: "{colors.board-aubergine}"
    textColor: "{colors.board-ink}"
    rounded: "{rounded.board}"
    padding: "20px"
  card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "14px"
  list:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.list}"
  list-row:
    textColor: "{colors.ink}"
    padding: "11px 12px"
  figure-row:
    textColor: "{colors.ink}"
    typography: "{typography.figure}"
    padding: "10px 12px"
  field:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 12px"
  chip:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "7px 12px"
  chip-selected:
    backgroundColor: "{colors.board-aubergine}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.pill}"
    padding: "7px 12px"
  nav-sidebar:
    backgroundColor: "{colors.board-aubergine}"
    textColor: "{colors.board-muted}"
    width: "232px"
  nav-item-active:
    backgroundColor: "{colors.board-raised}"
    textColor: "{colors.gilt}"
    rounded: "{rounded.nav-item}"
---

# Design System: AttendAI

## Overview

**Creative North Star: "The Maturitní Tablo"**

The class is shown the way Czech and Slovak schools have always shown a class: faces in oval mounts on a deep board. AttendAI recognises a class by its faces, so the faces are the one thing people remember. An aubergine board carries the shell (the sidebar on a laptop, the tab bar on a phone, the current-lesson plate, the review grid), and gilt edges the things that belong to that board. Everything else is work done on warm paper: white sheets, hairline rules, ink type.

The system is calm and administrative rather than dashboard-loud. Hierarchy comes from size and weight in the system sans, not from colour. Status is said in words with a small drawn icon, the way a register would say it, never as a green, amber or red blob. Red exists, but only for what is actually urgent. Key numbers sit in ruled lists that read like a ledger, not in KPI tiles.

This world replaced an earlier teal dashboard with traffic-light status pills; that look is the confirmed anti-reference.

**Key Characteristics:**
- Two materials: the aubergine board and warm-neutral paper. Nothing in between.
- Gilt appears only on the board.
- Faces in oval mounts are the signature, on the board and in lists.
- Status is a drawn icon plus plain text; no traffic-light colours.
- Flat: depth comes from board versus paper, never from shadows.
- One stroke icon family (24-unit grid, 2-unit stroke) shared with the brand mark.

## Colors

A two-material palette: a deep aubergine board with gilt detailing, set into warm off-white paper and near-black ink, with one reserved red.

### Primary
- **Board Aubergine** (board-aubergine): the shell. Sidebar, phone tab bar, the lesson plate, the review tablo, the start-screen brand plate. Off the board it is also the primary action colour, the selected chip, the switch track, and the "done" status colour.
- **Board Raised** (board-raised): the active sidebar item, the pressed or "needs a decision" tile on the review grid, the empty mount background.
- **Board Ink** (board-ink) and **Board Muted** (board-muted): text on the board; muted carries metadata lines, inactive nav items and absent marks.

### Secondary
- **Gilt** (gilt) with **Gilt Ink** (gilt-ink): the brand mark tile, the active nav label and badge, the plate's single main action, the Now/Next marker, portrait mount rings, and "present" ticks on the review tablo. Gilt Ink is the dark text that sits on gilt.

### Neutral
- **Paper** (paper): the app background behind every work area.
- **Sheet** (sheet): cards, lists, fields, footers, default buttons.
- **Sunk Sheet** (sheet-sunk): disabled buttons, segmented-control track, pressed list rows, list-portrait mount fill.
- **Ink** (ink): all body text, and the "needs a decision" status (set bold).
- **Muted Ink** (muted-ink): secondary text, chevrons, the inactive status.
- **Hairline** (hairline): every border and list divider.
- **Accent Soft** (accent-soft) and **Accent Mid** (accent-mid): the "done" tint on a tone card, consent item badges; Accent Mid is the hairline ring on list portraits and a progress-bar segment.
- **Decision Soft** (decision-soft) and **Inactive Soft** (inactive-soft): the offline strip, the unknown-face placeholder, and the empty track of the progress bar.

### Tertiary
- **Urgent Red** (urgent-red) with **Urgent Soft** (urgent-soft): absence alerts, paused processing, danger buttons. Nothing else.

Dark mode inverts the paper to a deep plum-black and lifts the accent to a pale mauve; the board stays aubergine and gilt does not change. Values live in `src/theme.ts` and the sidecar.

### Named Rules
**The No Traffic Light Rule.** Status never uses green or amber fills. Done is an aubergine tick, needs a decision is a bold ink clock, inactive is a grey dash, urgent is a red alert. Every status has its icon and its words; the colour alone never carries meaning.

**The Gilt Stays on the Board Rule.** Gilt is used only on aubergine surfaces. On paper, the same roles fall back to aubergine (actions) or the accent-mid hairline (portrait rings).

**The Red Is Earned Rule.** Urgent Red marks a real problem a person must act on. A normal "not taken yet" or "waiting" state is never red.

## Typography

**Display Font:** system sans (system-ui, -apple-system, Segoe UI, Roboto)
**Body Font:** the same system sans
**Label/Mono Font:** none; monospace appears only inside the CSV import field.

**Character:** One plain family, ordered entirely by size and weight. Figures use tabular numerals so columns of numbers line up and do not jitter while they count.

### Hierarchy
- **Board Display** (800, 32px, tight tracking): the class and subject on the lesson plate; at 28px the AttendAI wordmark on the start plate, at 20px in the sidebar.
- **Headline** (700, 26px): the screen greeting or main heading, with a small muted date or context line directly beneath.
- **Title** (700, 20px): screen header titles and in-page sub-headings.
- **Title Small** (700, 17px): status panels and empty-state titles.
- **Section** (600, 15px): headings above ruled lists ("Your lessons", "Absence alerts").
- **Body** (400, 15px / 21px): running text. Bold body is the banner title.
- **Body Small** (400, 13.5px / 19px): list row titles (bold), metadata lines, field labels (bold).
- **Caption** (400, 11.5px / 15px): list subtitles, first names under mounts, sync notes.
- **Status Label** (600, 12.5px, tabular): status text beside its icon; 700 for needs-a-decision and urgent.
- **Figure** (600, 17px, tabular, right-aligned): values in a Figures list.

### Named Rules
**The No Eyebrow Rule.** A heading stands alone. Context goes underneath it as a muted line (the date under the greeting), never as a small label above it.

**The Tabular Numbers Rule.** Every time, count, percentage or figure that can sit in a column uses tabular numerals; a number never breaks from its unit (non-breaking space before %).

## Layout

On a laptop (window ≥760px) content keeps a readable column capped at 880px and centred; below that it runs full width with a 16px gutter. Screens stack vertically with a 12px gap; sections add 10px above their heading and 8px between heading and list. At ≥1024px navigation becomes a 232px aubergine sidebar with the gilt brand mark pinned at its top; below that it is a 58px bottom tab bar (plus safe-area inset).

The lesson plate shows ten portraits at 58px mount width on a laptop and five at 44px on a phone, followed by a "+n" count. The review tablo wraps tiles at roughly six per row on a laptop and four per row on a phone.

## Elevation & Depth

The system is flat. There are no shadows anywhere. Depth is the contrast between the board and the paper, plus a sunk sheet tone for tracks and pressed rows. Pressed controls drop opacity (0.8 for buttons, 0.85 for tappable cards) or take the sunk sheet; on the board a pressed tile takes Board Raised.

### Named Rules
**The Two Materials Rule.** A surface is either board or paper. Lift is shown by moving something onto the board, never by casting a shadow.

## Shapes

Soft, consistent rounding that steps down with size: board plates 16px, cards 14px, buttons and lists 12px, fields and segmented tracks 10px, small buttons 9px, nav items 8px, review ticks 6px, chips fully round. Borders are 1px hairlines. The one non-rectangular form is the oval portrait mount (an ellipse at a 4:5 ratio, 1.6-unit ring), dashed when the face was not matched automatically. The brand mark is a 48-unit rounded square (13-unit radius) holding a viewfinder and tick drawn in the icon family's stroke.

## Components

### Buttons
- **Shape:** gently rounded (12px; 9px when small), 1px border in the fill colour.
- **Primary:** aubergine fill, white label, 600 weight 15px, 12px by 14px padding.
- **Gilt:** gilt fill with gilt-ink label. Used once per board, for the board's main action ("Take attendance", "Continue review").
- **Default:** white sheet with hairline border and ink label. **Danger:** white sheet, red border and label. **Ghost:** no fill or border, aubergine label (Sign out).
- **Disabled:** sunk sheet, hairline border, muted label, so a reason written on the button ("4 left to check") stays readable.
- **Busy:** a small spinner sits before the label in the label colour.

### Status (Pill)
- **Style:** no box, no fill. A 14px drawn icon (2.2 stroke) then the label in Status Label type.
- **Tones:** done = aubergine tick; needs a decision = ink clock, bold; inactive = muted dash; urgent = red alert, bold; a neutral tag is muted text with no icon.

### Chips and Segmented control
- **Chips:** fully rounded, hairline border on white; selected fills aubergine with white label.
- **Segmented:** sunk-sheet track (10px, 3px inset); the selected segment is a white sheet with ink 600 label.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** white sheet with hairline border. Tone cards (Banner) fill with the tone's soft tint and drop the border; needs-a-decision keeps the white sheet with a 1px ink outline instead of a tint.
- **Shadow Strategy:** none (see Elevation).
- **Internal Padding:** 14px, 8px gap.

### Lists and Figures
- **List:** one white sheet, 12px radius, hairline border, hairline dividers between rows.
- **List Row:** bold small title, caption subtitle, optional left portrait, right status, and a muted chevron when tappable; 11px by 12px padding; pressed row takes the sunk sheet.
- **Figures:** key numbers as a ruled List. Label on the left in body small, the value right-aligned in Figure type, coloured by tone only when it is a status.

### Inputs / Fields
- **Style:** white sheet, hairline border, 10px radius, 15px text, 10px by 12px padding, bold small label above.
- **Toggle:** aubergine track when on, hairline track when off, white thumb.

### Navigation
- **Sidebar (≥1024px):** aubergine, 232px wide, gilt brand mark and 20px/800 wordmark at the top. Items are 15px/600 in Board Muted with a 24px stroke icon; the active item turns gilt on a Board Raised background (8px radius). Badges are gilt with gilt-ink numerals.
- **Bottom bar (phone):** the same aubergine and colours, 11px/500 labels under icons, no top border.

### Board Plate (signature)
The current-lesson plate: an aubergine panel (16px radius, 20px padding). Class and subject in Board Display, a gilt clock and "Now"/"Next" on the right, one Board Muted metadata line with tabular numbers, a row of portraits in gilt oval mounts with first names in caption type, students taken by hand dimmed to 42%, and a single gilt button.

### Portrait Mount (signature)
An illustrated head and shoulders clipped to an oval. On the board the ring is gilt over a Board Raised ground; off the board (Avatar) the same oval takes an Accent Mid hairline ring over the sunk sheet. On the review tablo each tile is a mount: present = gilt tick and confidence, absent = muted cross with the mount dimmed, needs a decision = dashed ink ring and clock on a Board Raised tile, taken by hand = dashed muted ring with present/absent tick buttons. State is always written under the face.

### Icons
One stroke family: 24-unit view box, 2-unit stroke, round caps and joins, no fills. Tab bars, chevrons, status marks and the brand mark all draw from it.

## Do's and Don'ts

### Do:
- **Do** put the shell, the current lesson and the review grid on the aubergine board, and all other work on paper sheets.
- **Do** show every status as a drawn icon plus words: aubergine tick, bold ink clock, grey dash, red alert.
- **Do** use gilt only on the board, and keep one gilt action per board.
- **Do** show people in the oval mount, gilt-ringed on the board and hairline-ringed in lists.
- **Do** present key numbers as a ruled Figures list with right-aligned tabular values.
- **Do** cap content at an 880px column from 760px up, and switch to the sidebar at 1024px.

### Don't:
- **Don't** use green, amber or yellow fills or dots for status, or any traffic-light colour coding.
- **Don't** use Urgent Red for anything that is not a real problem someone must act on.
- **Don't** put gilt on paper surfaces.
- **Don't** set a small label or eyebrow above a heading; put context beneath it.
- **Don't** build KPI tiles or big-number cards; use Figures.
- **Don't** add shadows; depth comes from board versus paper.
- **Don't** introduce a display or brand webfont; the system sans carries all hierarchy.
- **Don't** use typed glyphs (✓, •, →) as icons; draw them from the stroke icon family.
