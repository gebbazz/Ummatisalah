# RP-117 — Quran Arabic, translation and audio isolation regression

Date: 2026-12-05
Branch: rp-117-quran-translation-audio-isolation
Base: rp-116-prayer-alert-fallback-regression

## Scope
- Use deterministic AlQuran Cloud fixtures in mobile and desktop Chromium tests.
- Verify each Quran verse renders Arabic script and English translation in distinct paragraph elements.
- Verify word-sync spans are attached only to Arabic Quran words.
- Start mocked Ayah audio playback, advance the media clock and confirm amber word highlighting stays inside Arabic text.
- Confirm both Arabic and translation text content remain unchanged during playback.
- Preserve bookmarks, reciter audio controls, prayer alerts, notification fallbacks, offline recovery and automatic updates.

## Release boundary
- This is a browser regression using mocked Quran API/audio responses; it is not a religious-text content audit or real network streaming test.
- No production deployment, PR merge or physical-device verification in this milestone.

## Release metadata
- App version: 2026.12.05-RP117
- Service-worker cache: ummahsalah-v117-20261205
