# RP-104 — Floating Quran player CSS selector fix

## Finding
RP-103 Chromium browser testing exercised bookmark navigation and floating-player audio interactions for both confirmed EveryAyah reciters. Play/pause/next/stop behavior passed at mobile and desktop viewports. The final uncaught-page-error assertion detected a DOMException from an invalid CSS selector:
.quran-word.bg-amber-300/75

The slash in the Tailwind class made that selector invalid when the controller fell back to locating the active word highlight.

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

## Validation boundary
RP-103 run 47391893274: bookmark and floating-player interactions passed on mobile and desktop; the final error assertion failed because of the invalid selector described above. RP-104 Node and Chromium CI must be verified before marking the fix complete. The test uses mocked Quran API responses and fake media events; live audio, physical devices and production deployment remain unverified.
