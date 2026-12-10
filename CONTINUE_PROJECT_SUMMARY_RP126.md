# UmmahSalah — continuation summary RP-126

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-126-al-mulk-full-surah-coverage
Base: rp-125-al-bayyinah-full-surah-audio
PR: pending CI validation; intended draft PR #36
RP-125 remains draft/open/unmerged. No deployment.

## Objective
Extend the real-app full-Surah live audio integration coverage to Al-Mulk (Surah 67, 30 Ayahs), for both protected reciters, while preserving the existing Al-Fatihah and Al-Bayyinah checks.

## Changes
- Generalized the test-only synthetic Quran API fixture to provide 30 placeholder rows for Surah 67; these are UI test placeholders, not Quran text.
- The integration test loads Al-Mulk through the app's numeric Surah loader and checks 30 displayed Ayah rows and a 30-item playback playlist.
- The test verifies the exact sequential EveryAyah URLs 067001.mp3 through 067030.mp3 for Saad al-Ghamdi and Yasir al-Dawsari.
- Requires 30 audio-ended events per reciter, exact ordered track creation, and zero media errors.
- Existing Al-Fatihah (7) and Al-Bayyinah (8) live tests remain in place.
- Real EveryAyah media remains unmocked. Only the text/API response that creates the UI rows is synthetic.
- Increased per-Surah playback timeout to 15 minutes and live workflow job limit to 30 minutes to avoid false failures on a longer chapter.
- Added Node assertions for Al-Mulk coverage and updated CI artifact naming to RP-126.
- No production app runtime code, release metadata, service-worker cache, or user data behavior changed in this test-only milestone.

## Validation
- Node regression, Chromium mobile/desktop, and live audio workflows: pending.
- Do not claim Al-Mulk playback passed until both reciters complete all 30 Ayahs with zero media errors in the live workflow.

## Limits
A successful RP-126 run verifies three Surahs in CI Chromium. It does not prove all 114 Surahs, physical Android/iOS device playback, offline device behavior or future provider uptime.

## Release boundary
Keep RP-126 draft/unmerged and keep RP-125 unmerged. No production deployment without explicit approval.
