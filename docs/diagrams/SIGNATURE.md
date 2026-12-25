# Signature: what makes this Atlas Credify's

Written from the audit (AUDIT.md). The design system is shared with other atlases; these choices are not.

## Brand, as found
The surfaces differ.
- **Marks:** the site icon (`landing/src/app/icon.png`) is a black ring "C" with a red dot; the extension icon is a blue-purple shield with a white check; the platform and extension pages also use a square text mark holding a serif C. The Atlas favicon redraws the square C.
- **Colours and type, site:** deep brand red (`#C1121F`) on warm paper (`#F5F0E8`), DM Serif and IBM Plex Mono.
- **Studio:** Playfair Display and Inter. **Extension:** Inter with a blue accent (`#2563eb`).
- The Atlas follows the site. It keeps Plex Mono for code; its serif is Cormorant Garamond.
- **Tone:** plain and declarative, about checking claims.

## World
- **Nouns:** claim, sentence, evidence, source, stance, weight, relevance, score, confidence, verdict.
- **Objects:** the highlighted sentence, the tooltip, the evidence side panel, a list of sources with their kinds.
- **Verbs:** highlight, extract, search, judge, weigh, settle, keep.

## Heartbeat
A reader highlights a sentence and it comes back with a score and the sources behind it.
Plate 13 performs it; the story "Verify from any page" walks through it.

## Motif
A **score rule**: a fine graduated line from 0.00 to 1.00 on which weighted sources settle into one needle. In full, on the cover, its six long strokes are the source weights 0.95, 0.90, 0.85, 0.80, 0.70 and 0.30 (`SOURCE_WEIGHTS` in `backend/config.py`). Chapter cards carry a plain tick rule, and the engine on the map a graduated scale.

## Signature accent
The brand red, deepened and softened into a madder: `#D08A8C` on Obsidian, `#8E2A35` on Ivory. It marks focus, the needle and requests in motion. It replaces champagne; the canvas does not change.

## Real screens
Plate 04 draws simplified versions of the extension's tooltips, side panel, popup and details panel, using their own wording. The popup's error and Retry state is not drawn. The sentence and values are labelled as an example.

## Cover test
Put another product's name on the cover and the score rule with its source weights no longer makes sense.

## Fonts
Cormorant Garamond, Hanken Grotesk and IBM Plex Mono, all under the SIL Open Font License, embedded from the pinned `@fontsource` packages.
