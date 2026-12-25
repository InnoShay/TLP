# Signature: what makes this Atlas Credify's

Written from the audit (AUDIT.md). The design system is shared with other atlases; these choices are not.

## Brand, as found
- **Logo:** a square mark holding a serif C. The Atlas favicon redraws it.
- **Colours:** a deep brand red (`#C1121F`) on warm paper (`#F5F0E8`).
- **Type:** DM Serif for headings, IBM Plex Mono for detail. The Atlas keeps Plex Mono for code; its serif is Cormorant Garamond.
- **Tone:** plain and declarative, about checking claims.

## World
- **Nouns:** claim, sentence, evidence, source, stance, weight, relevance, score, confidence, verdict.
- **Objects:** the highlighted sentence, the tooltip, the evidence side panel, a list of sources with their kinds.
- **Verbs:** highlight, extract, search, judge, weigh, settle, keep.

## Heartbeat
A reader highlights a sentence and it comes back with a score and the sources behind it.
Plate 13 performs it; the story "Verify from any page" walks through it.

## Motif
A **score rule**: a fine graduated line from 0.00 to 1.00 on which weighted sources settle into one needle. The four long strokes are the source weights 0.95, 0.85, 0.70 and 0.30, as in `backend/services/consensus.py`. It appears on the cover, on chapter cards and inside the engine on the map.

## Signature accent
The brand red, deepened and softened into a madder: `#D08A8C` on Obsidian, `#8E2A35` on Ivory. It marks focus, the needle and requests in motion. It replaces champagne; the canvas does not change.

## Real screens
Plate 04 redraws the extension's loading tooltip, result tooltip, side panel, popup and error from their source. The sentence and values shown are labelled as an example.

## Cover test
Put another product's name on the cover and the score rule with its source weights no longer makes sense.

## Fonts
Cormorant Garamond, Hanken Grotesk and IBM Plex Mono, all under the SIL Open Font License, embedded from the pinned `@fontsource` packages.
