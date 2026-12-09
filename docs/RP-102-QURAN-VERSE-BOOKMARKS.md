# RP-102 — Quran verse highlighting and chapter/verse bookmarks

## User request
Add a way to highlight a Quran verse and bookmark either the highlighted verse or the whole chapter, while preserving existing Quran interface features and saved bookmarks.

## Implementation
- Added a dedicated Highlight control to each rendered Ayah row. It selects one verse at a time and visually emphasizes the complete row with an amber border/background; selecting the same verse again clears the highlight.
- Kept word-level clicks unchanged: clicking a Quran word still starts/seeks its verse audio. Highlighting is a separate explicit control and does not alter audio playback.
- Reused the existing top bookmark button as a context-aware action: with a highlighted verse in the currently selected Surah it saves/removes that exact Ayah; with no current verse selection it saves/removes the chapter.
- Preserved the legacy chapter bookmark object shape { num, label }. New verse records use { type: 'verse', num, ayah, label }, so existing localStorage records remain readable without migration or deletion.
- Added translated highlight, bookmark, bookmark-list and feedback labels for all seven supported languages (English, Danish, Arabic, Turkish, Urdu, Swahili and Somali).
- Mixed chapter and verse bookmarks appear in the same bookmark list and jump selector. Verse bookmarks reopen the relevant Surah, restore the selected verse highlight, and scroll it into view.
- Existing remove-one and clear-all actions work for both bookmark types.
- Kept playback row indicators separate from selected-verse border styling to avoid playback clearing the highlight.
- Synchronized the numeric Surah field when the Surah selector changes, preventing chapter bookmarks from using a stale number.

## Compatibility and safety
- No Quran Arabic/translation text, reciter mappings, audio URL generation, word timing, playback controls, floating player, or mosque/prayer logic was intentionally changed.
- Existing chapter bookmarks remain valid and visible. No destructive localStorage migration is performed.
- Bumped app, manifest, service-worker and generated downloadable service-worker cache metadata to RP-102.
- Service-worker cleanup remains scoped to prior UmmahSalah app-shell caches; Quran audio and unrelated caches are not targeted.

## Automated validation
- 21 Node.js regression tests are intended to cover legacy chapter compatibility, distinct chapter/verse identities, verse selection/highlight toggling, context-aware chapter/verse bookmarks, verse navigation/scroll restoration, mixed bookmark removal/clear, floating player behavior, reciter source mappings and service-worker cache preservation.
- Four inline JavaScript blocks and standalone sw.js are checked with node --check.
- manifest.json and version.json are parsed as JSON.

## Not verified
- A real-browser visual/manual test of selecting and bookmarking verses remains outstanding because Chromium headless has previously timed out in this environment.
- Physical mobile devices and production deployment have not been tested or performed.
