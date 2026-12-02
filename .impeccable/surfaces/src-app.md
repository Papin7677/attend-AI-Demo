---
version: 1
slug: "src-app"
primary_target: "src/app"
related_targets: ["src/components"]
---

# AttendAI app (all roles)

Scope: every screen in `src/app/` and the shared UI in `src/components/`. Mode: Operate. Shown mostly in a laptop browser to investors, must also work on a phone.

## Direction contract

THESIS: The class shown as a maturitní tablo. The product recognises a class by its faces, so the faces sit in oval mounts on a deep board and are the one thing people remember. This replaces the generic teal dashboard with green/amber/red status pills.

OWN-WORLD: An aubergine board (#3B1F2B) is the shell: sidebar on laptop, tab bar on phone, the current-lesson plate. Gilt (#C9A55A) only on the board: the brand mark, the active nav item, the plate's main button, the portrait mounts. Work areas are warm-neutral paper (#F6F4F0) with white sheets and hairline rules. Ink #1E1A1D. Status is a drawn icon plus plain text: tick for done (aubergine), clock for needs a decision (ink, bold), dash for inactive (grey), alert for urgent (red #B23A3A, used only for real problems). System sans font; hierarchy comes from size.

STORY: The investor sees a teacher's day at a glance, the current class as faces on a board, and one gilt action. They understand that a photo becomes a confirmed list in seconds and that trust facts (deletions, consent, audit) are visible.

FIRST VIEWPORT: Laptop: aubergine sidebar on the left (gilt brand mark, role tabs). The main column is capped at a readable width. Top of the column: the greeting as the heading with the date beneath it. Then the board plate: the class and subject large, with a gilt Now/Next status on the right; one muted line with time, room, students, by face and by hand; ten class portraits in gilt oval mounts with first names (five on a phone) plus a "+n" count; a gilt "Take attendance" button. Under the plate, one line of time saved (demo data). Below that, lessons and alerts as ruled lists with icon-and-text statuses. List portraits everywhere use the same oval mount with a hairline ring.

FORM: Grounded candidate 1 of 7 (maturitní tablo), chosen by the user as IMPECCABLE'S PICK over the rolled two-ink textbook. seed:bcb12262dd615c8e

SIGNATURE: Faces in gilt-edged oval mounts on the board: on the lesson plate, and on the attendance review grid, where each tile is a mount and its state is shown in text under the face.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
