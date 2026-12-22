# Narration, effects and texture provenance (development only)

This folder is excluded from deployment (`docs` is listed in `.vercelignore`). It keeps the technical record that was removed from public pages on 18 November 2026, when the owner asked that tool credits not be shown on the site.

- **Voice instructions:** generated with ElevenLabs, stock voice "Sarah", model `eleven_multilingual_v2`. Per-lesson bytes and SHA-256 are in `catalog.json`. That file used to be served as `data/narration/catalog.json`; no page read it, and only the tests and `scripts/assemble-narration.py` use it.
- **Sound effects:** generated with ElevenLabs, model `eleven_text_to_sound_v2`, as recorded in `catalog.json` → `soundEffects`.
- **Cotton texture atlas** used by `js/animation/avatar.js`: recorded in `docs/animation-release-2026-11-16.md`.
- **Licence basis:**
  - ElevenLabs' help centre says audio generated during a subscription keeps a commercial licence, while audio generated outside a subscription always requires attribution ("What happens to my content after my subscription ends?", read 18 November 2026).
  - **Owner confirmation (18 November 2026):** the owner confirmed that the ElevenLabs account was on a paid subscription when this narration and these effects were generated, and that it is still on a paid subscription. That is the basis for publishing without an attribution line.
  - **Not independently verified:** a read-only subscription API check on 18 November returned HTTP 500, a second check by root timed out, and a narrow invoice search found nothing. This note records the owner's statement, not billing proof.
- **November 2026, nothing re-recorded:** the audio files, cues, timing and their hashes stayed as they were; only the descriptive fields (`provider`, `voice`, `model`) were removed from the public manifests.
- **December 2026, 125 lines (172 places) re-worded without new recordings:** the lines whose movement descriptions were corrected (and the opening lines of Songahm 1–3) were put together offline from the recordings above, sentence by sentence and, where no whole sentence existed, from runs of the same speaker's words. Nothing was generated and no service was used. `rejoined-lines.json` lists every cut; `scripts/rejoin-narration.py` rebuilds all 46 tracks and their timing from it and from the recordings of commit `e565dfe`, byte for byte.
  - Checked with the Mac's on-device speech recogniser (each joined line is heard as written), by level across each join and by the sound of each cut's edges. No person has listened to the joined lines yet.
- **Effects tracks** are now encoded at a constant 24 kbit/s, so that a seek lands on the right moment, and each sound is placed where the technique visibly lands (`scripts/narration_timeline.py`).
