# Atlas progress

## Done
- M0: brief saved, ignore entries, this file (merged).
- M1: AUDIT.md, CHECKLIST.md, model, inventory and check scripts, plate catalogue, story scripts (merged).
- M2: design slice. Cover, map with three depths and one dive, plates 01, 04, 07, 09 and 13, the "Verify from any page" story, build, checks and browser test.

- M3: essential plates, grand tour and the flow stories.

- M4: all 29 plates and 9 stories.

- M5: lenses, impact, trace, set pieces, gallery, handbook, filmstrips, SVG and PNG export, text outline, a shareable edition without open-risk plates or internal names.

## Using it
- Open `docs/diagrams/index.html` and choose "Begin the tour". Build and test: see README.md.

## Not yet passed
- The blind-reader test (brief section 8, at least 14 of 15). Five rounds with new questions each time were answered fully 8, 8, 8, 11 and 9 times of 15. Missing facts were added after rounds one to four. On 2026-12-29 the owner chose to merge M5 without it; the test remains unpassed.

## Not yet built
- Table plates have no drawings; the journey and score plates need their drawings.
- The tour has no camera shots and runs well under ten minutes.
- Speaker notes sit over the presented screen; there is no separate speaker window.
- Set-piece data (traces, example weights, time-lapse dates, lenses) lives in `src/js/70-modes.js`, not in the model, so the stale check does not watch it.
- On narrow screens, map labels can collide.
- Exported images carry the plate only, without its title or legend.
- The MP4 recorder (`scripts/record.mjs`) has not been run.

## Decisions
- Atlas files live only under `docs/diagrams/`, kept out of product builds.
- Views hold membership now; M2 adds hand-placed layout.
- Status of a claim the code lacks: Proposed unless a roadmap names it (then Planned).

## Open questions
- See AUDIT.md, "Open questions".
