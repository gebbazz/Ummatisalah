# RP-104 — Floating Quran player CSS selector fix

## Finding
RP-103 Chromium browser testing exercised bookmark navigation and floating-player audio interactions for both confirmed EveryAyah reciters. Play/pause/next/stop behavior passed at mobile and desktop viewports. The final uncaught-page-error assertion detected a DOMException from an invalid CSS selector:
.quran-word.bg-amber-300/75

## Fix
Changed the selector to:
.quran-word[class~="bg-amber-300/75"]

This matches the exact class token without needing an escaped slash and avoids changing audio, playlist, event or UI behavior.

Added a Node regression assertion for the corrected selector.

## Release metadata
- App version: 2026.12.04-RP104
- Service-worker cache: ummahsalah-v104-20261204
- Manifest and downloadable version metadata updated.
- Cache cleanup still targets only previous UmmahSalah app-shell caches.

## CI verification
GitHub Actions run 47392616837 completed successfully:
- service-worker-tests: success
- quran-browser-regression: success
- Browser logs explicitly confirm PASS on mobile and desktop, including bookmark persistence/navigation and Saad/Yasir floating-player play, pause, next and stop.

## Compatibility and validation boundary
- No Quran text, translation, bookmark schema, audio source mapping or playback logic was intentionally changed.
- The browser test uses mocked Quran API responses and fake media events. It does not prove live audio playback, physical device behavior or production deployment.
- No merge or production deployment has occurred.
