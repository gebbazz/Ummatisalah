# UmmahSalah — portable project continuation summary

Checkpoint: 2026-12-04  
Latest working branch: `rp-98-quran-reciter-audio-regression-fix`  
App version: `2026.12.04-RP98`  
Repository: https://github.com/gebbazz/Ummatisalah  
Default branch: `main`  
Production deployment: not performed or verified in this work session.

This document is the handover source for another ChatGPT account or agent. Read it before editing. The actual GitHub tree and current source files take precedence over older summaries.

## 1. Start here

1. Inspect current branches, PRs and commit status before editing.
2. Continue from `rp-96-cache-preservation-runtime-fix`, unless its dependency chain has since been merged.
3. Preserve the existing application; do not restart or redesign it.
4. For each milestone, commit to GitHub, open/update a PR, run appropriate tests, generate an RP ZIP, and update this summary plus the chronological prompt history.
5. Do not merge PRs or deploy to production without explicit user approval.

## 2. Current GitHub state

| RP | Branch | PR | Base | State |
|---|---|---|---|---|
| RP-92 | `rp-92/global-mosque-discovery` | [#1](https://github.com/gebbazz/Ummatisalah/pull/1) | main | Open, draft, unmerged |
| RP-93 | `rp-93/osm-data-safety-and-filter-refresh` | [#2](https://github.com/gebbazz/Ummatisalah/pull/2) | main | Open, draft, unmerged |
| RP-94 | `rp-94-mosque-schedule-provenance` | [#3](https://github.com/gebbazz/Ummatisalah/pull/3) | RP-93 | Open, draft, unmerged |
| RP-95 | `rp-95-unverified-iqamah-ui` | [#4](https://github.com/gebbazz/Ummatisalah/pull/4) | RP-94 | Open, draft, unmerged |
| RP-96 | `rp-96-cache-preservation-runtime-fix` | [#5](https://github.com/gebbazz/Ummatisalah/pull/5) | RP-95 | Open, draft, unmerged |
| RP-97 | `rp-97-unverified-iqamah-assistant-guard` | [#6](https://github.com/gebbazz/Ummatisalah/pull/6) | RP-96 | Open, draft, unmerged |
| RP-97 | `rp-97-unverified-iqamah-assistant-guard` | [#6](https://github.com/gebbazz/Ummatisalah/pull/6) | RP-96 | Open, draft, unmerged |

Review dependency order: RP-92 → RP-93 → RP-94 → RP-95 → RP-96. PR #2 currently targets main despite being based on RP-92; PR #3 is based on RP-93; PR #4 is based on RP-94; PR #5 is based on RP-95. Retarget PRs as needed after earlier merges. Do not merge without approval.

Branch links:
- https://github.com/gebbazz/Ummatisalah/tree/rp-92/global-mosque-discovery
- https://github.com/gebbazz/Ummatisalah/tree/rp-93/osm-data-safety-and-filter-refresh
- https://github.com/gebbazz/Ummatisalah/tree/rp-94-mosque-schedule-provenance
- https://github.com/gebbazz/Ummatisalah/tree/rp-95-unverified-iqamah-ui
- https://github.com/gebbazz/Ummatisalah/tree/rp-96-cache-preservation-runtime-fix
- https://github.com/gebbazz/Ummatisalah/tree/rp-97-unverified-iqamah-assistant-guard
- https://github.com/gebbazz/Ummatisalah/tree/rp-97-unverified-iqamah-assistant-guard

## 3. Restore-point history

### RP-92 — worldwide mosque discovery
Introduced the discovery panel, Nominatim city/area lookup, Overpass mosque search, candidate cards, user-controlled Add action, timezone lookup, local custom mosque persistence, dynamic directory filters and version/cache bump.

### RP-93 — external-data safety and discovery resilience
Added escaping for OSM-derived card content, HTTP/HTTPS validation for mosque websites, fallback Overpass endpoints and timeouts, dynamic city/country filter updates and version/cache bump.

### RP-94 — schedule provenance and timezone validation
Removed the invented 13:00 Jumu'ah default and invented congregation offsets for newly discovered OSM mosques. Marks congregation schedules unverified, validates coordinate bounds and IANA timezone results with a 15-second timeout, applies regional defaults and refreshes the selected mosque.

### RP-95 — hide unverified congregation times
Added localized unverified-schedule wording in all seven supported languages. Prevents prayer cards, Jumu'ah fields and seven-day timetable from presenting derived Adhan values as verified Iqamah/Jumu'ah data.

### RP-96 — runtime initialization, cache preservation and regression tests
- Fixes a temporal-dead-zone bug by initializing `congregationVerified` before the timetable subtitle references it.
- Removes broad CacheStorage deletion from the in-app version-update path.
- Service-worker activation now deletes only previous UmmahSalah app-shell caches, including the legacy timestamp-suffix naming format.
- Preserves Quran audio and unrelated user caches.
- Aligns the downloadable service-worker generator with the safe policy.
- Restricts generated service-worker caching to app-shell requests and provides an explicit offline 503 fallback for uncached non-navigation shell assets.
- Fixes generated version metadata that was incorrectly hardcoded to RP-15.
- Adds `tests/service-worker-cache-policy.test.js`, a Node.js built-in regression suite.
- Adds `.github/workflows/test.yml` to run those tests on pull requests using Node.js 22.
- Updates app, manifest, service-worker and version metadata to RP-96.

RP-96 validation:
- All three inline JavaScript blocks parsed successfully.
- Standalone service-worker script parsed successfully.
- Static checks passed for declaration order, version consistency and cache policy.
- Mock CacheStorage activation confirmed old UmmahSalah app-shell caches are removed while Quran audio, user-data and unrelated caches are preserved.
- Node.js regression suite: **4 passed, 0 failed** (activation cache policy, offline navigation fallback, explicit 503 fallback, non-app-shell/cross-origin bypass).
- GitHub Actions pull-request workflow completed successfully on the latest RP-96 commit: [run 47162855107](https://github.com/gebbazz/Ummatisalah/actions/runs/47162855107).
- Live browser, physical-device, staging and production tests remain outstanding.

## 4. RP-97 — unverified congregation schedule safeguards and provenance audit

- Disables Iqamah arrival alerts, vibration and notifications for mosques explicitly marked unverified.
- Skips Adhan-to-Iqamah countdown windows for unverified mosques; next-prayer countdown remains Adhan-based.
- Shows localized unverified labels in the next-prayer Iqamah field and iOS widget.
- Skips Friday Khutbah reminders for unverified mosque schedules.
- Guards Rafiki Jumu'ah answers and mosque-switch summaries against unverified values.
- Removes the invented Khutbah + 25-minute fallback for missing Jumu'ah Iqamah.
- Adds two source regression tests; total suite is six tests.
- Adds `docs/RP-97-SCHEDULE-PROVENANCE-AUDIT.md`.

Critical provenance finding: the built-in `MOSQUES` array contains 147 static records and none has an explicit `scheduleVerified` flag. Missing flags are currently treated as verified. RP-97 does not change all records to unverified without a safe per-record review, because that could suppress official/authorized timetables and user data. The audit defines evidence required before migration. CI result pending. Browser/device/live timetable testing outstanding.

PR #6: https://github.com/gebbazz/Ummatisalah/pull/6

## 5. Source-lineage finding

The older RP-91 handover describes a modular project with files such as `assets/js/app.js`, `auth-ui.js`, Quran controllers, provider adapters, a Supabase Edge Function and an npm test suite.

Recursive GitHub tree inspections of both `main` and the RP-95 branch show a monolithic project containing `index.html`, `sw.js`, `manifest.json`, `version.json`, `README.txt`, `_headers`, an icon, a static GitHub Pages workflow and documentation. No `assets/js`, backend, Supabase function or npm test suite was present in those trees.

**Conclusion:** the modular RP-91 package is not part of the current GitHub repository snapshot. Its separate location/source lineage remains unknown. The GitHub repository is the current working source of truth unless the user supplies the original RP-91 package for comparison. Do not import modules or assume tests from the absent architecture.

## 6. Historical feature and requirement inventory — verify actual tree

Project history mentions:
- Seven languages: English, Danish, Arabic, Turkish, Urdu, Swahili and Somali.
- Prayer calculation methods, Standard/Hanafi Asr, timezone/DST and high-latitude rules.
- Official mosque timetable precedence, including Masjid al-Iman 2026 and authorized schedule imports.
- Quran Arabic, translations, Tajweed, bookmarks, reciters, audio and verse synchronization.
- Offline Quran downloads/library/search/storage management.
- Qiblah, Hijri/Gregorian calendar, reminders, notifications, habits and assistant UI.
- PWA installation, service-worker update propagation and offline app shell.
- Security headers/CSP, accessibility and mobile navigation.

Historical handover mentions do not prove every feature exists in the current GitHub branch. Verify the actual code.

## 7. Non-negotiable rules

### Prayer and mosque data
- OSM is location metadata, not an authoritative prayer timetable.
- Never invent mosque names, coordinates, Adhan, Iqamah or Jumu'ah times.
- Label calculated Adhan separately from mosque-verified schedules.
- Keep unverified Iqamah/Jumu'ah explicitly marked unverified.
- Preserve official Masjid al-Iman and mosque-authorized schedules.
- Never overwrite good data after provider failure, incomplete payload or stale response.
- Do not scrape private mosque dashboards. Use only mosque-authorized iCal/CSV/Excel feeds where applicable.

### Provider credentials and privacy
- Never put provider keys in frontend code, browser storage, GitHub or chat.
- Keep provider secrets server-side.
- Local discrepancy reports remain local until the user explicitly exports/shares them.
- Do not clear browser storage as a troubleshooting shortcut.

### Quran integrity
- Never rewrite canonical Quran Arabic or bypass validation.
- Preserve Tajweed, verse order/counts, translations, bookmarks, learning progress and audio caches.

### PWA and CacheStorage
- Update checks may run on startup, reconnect, foreground/visibility restoration and periodic foreground polling.
- Do not promise to wake a closed/offline/suspended app.
- Cache cleanup must preserve Quran audio and unrelated user data. Only retire caches positively identified as old UmmahSalah app-shell caches.

### Release and deployment honesty
Distinguish source/static-tested, mocked-provider-tested, live-provider-tested, staging-deployed, physical-device-tested and production-deployed. Syntax parsing is not browser testing. A draft PR is not a release. A ZIP is not deployment.

## 8. Next priorities

1. The GitHub Actions regression workflow is green; next, browser-test prayer view after the declaration-order fix.
2. Browser-test prayer view after the declaration-order fix.
3. Test service-worker activation with real browser CacheStorage containing old app-shell, Quran-audio and unrelated caches.
4. Test offline navigation and the app-shell 503 fallback.
5. Extend regression coverage to generated service-worker output and prayer-view version/provenance display.
6. Test mosque discovery in Copenhagen, London, Berlin, Nairobi, Italy and an unmatched location, clearly distinguishing live data from fixtures.
7. Verify timezone and prayer calculations independently; do not present calculated times as mosque-verified.
8. Test selected mosque persistence, refresh/reopen behavior, offline operation and PWA updates.
9. Review PR dependency sequencing; do not merge without user approval.
10. At the next milestone, create the next RP, update versions/cache names, generate a ZIP and update both handover files.

## 9. Required deliverables every milestone

1. GitHub branch and source commits.
2. Draft/review PR link.
3. Downloadable RP ZIP. If it is only a handover/changeset package, label it honestly and do not call it a full source archive.
4. Updated chronological prompt history.
5. Updated portable project summary and master continuation prompt.
6. Honest test results and outstanding limitations.

## 10. Instruction to the next agent

Continue from `rp-97-unverified-iqamah-assistant-guard`. The current GitHub repository is monolithic; the separate modular RP-91 package has not been located. Focus next on PR checks and browser validation of prayer rendering, CacheStorage preservation and offline behavior. Preserve all features and data. Do not merge, deploy, invent schedules, expose secrets or claim live verification without evidence.


## 10. RP-98 — Quran reciter audio regression fix

The supplied RP-97 source and current RP-97 GitHub branch both lacked Saad al-Ghamdi and Yasir al-Dawsari in the reciter selector. The dedicated audio mappings documented for RP-87 were also missing. The immediate cause was a later source update removing the selector entries and mapping layer, while the existing tests did not guard reciter continuity.

RP-98 restores both reciters through explicit EveryAyah ayah-by-ayah sources:
- Saad al-Ghamdi: `Ghamadi_40kbps`
- Yasir al-Dawsari: `Yasser_Ad-Dussary_128kbps`

Arabic and translation content continue to come from AlQuran Cloud. For these two reciters, a supported audio edition is used for the API request and the displayed verse audio is resolved to the dedicated EveryAyah MP3 URL. Alafasy word timings are not applied to the different reciters. Quran cache namespace is bumped to v3; app/PWA version is RP-98.

Regression prevention: tests assert the selector entries, directory mappings, URL resolver, playback integration, supported API fallback and timing guard. A future update removing either mapping should fail CI.

Validation: three inline JS blocks and standalone `sw.js` pass `node --check`; Node.js regression suite **10/10 passed**; GitHub Actions run #22 completed successfully: https://github.com/gebbazz/Ummatisalah/actions/runs/47374672186. EveryAyah directory listings confirm both source folders and list sample ayah files (including 001001.mp3) for each. Direct MP3 streaming and end-to-end browser playback could not be verified because outbound network/DNS access was unavailable.

Next release-readiness tasks:
1. Verify both reciters play real audio for a short Surah and a longer Surah in a browser.
2. Verify verse-by-verse progression, single-ayah playback, stop/pause/resume and selected-reciter persistence.
3. Continue browser/PWA/offline and mosque discovery checks.
4. Do not merge PRs or deploy without explicit approval.


## 11. RP-99 — Quran audio source audit and browser-validation checkpoint

Current source branch: `rp-99-browser-validation-and-audio-source-audit` (based on RP-98). The RP-98 Quran reciter source mappings and 10-test regression suite remain unchanged. RP-99 is a documentation/validation checkpoint; app runtime version and service-worker cache remain RP-98.

Validation rerun: four inline scripts and standalone `sw.js` pass `node --check`; Node tests pass 10/10. Chromium browser launch timed out at 15 seconds without DOM output. Direct EveryAyah MP3 requests failed before HTTP due to DNS resolution failure. Consequently actual browser rendering, MP3 streaming, media decode and playback are **not verified**.

Independent public catalogue evidence supports the source folder names and ayah file layout: Saad `Ghamadi_40kbps` (6,347 files; no upstream omissions reported) and Yasir `Yasser_Ad-Dussary_128kbps` (6,350 files; no upstream omissions reported). Each ayah is named `SSSAAA.mp3`; `001001.mp3` is Al-Fatihah 1:1. These catalogues are corroboration, not live origin health checks. Do not silently change providers or claim playback success.

References:
- https://huggingface.co/datasets/Quran-Auido/saad-al-ghamdi-40kbps
- https://huggingface.co/datasets/maqra-project/yasser-ad-dossari-128kbps
- https://allahservants.com/en/listen/saad-ghamdi
- https://allahservants.com/en/listen/yasser-dosari

Next: perform real browser/network playback tests for both reciters across short/medium/long Surahs and all controls; verify PWA cache/offline retention and prayer rendering; continue mosque discovery/timezone checks. Keep all PRs unmerged and do not deploy without explicit approval.

## Permanent per-prompt deliverables
After every development prompt or milestone, produce a sequential RP ZIP, updated master continuation prompt, chronological user-prompt text file, portable project summary, and honest validation report.


RP-99 CI validation update: GitHub Actions pull-request workflow run #26 completed successfully on the RP-99 head commit (https://github.com/gebbazz/Ummatisalah/actions/runs/47377204162). This confirms the configured Node.js regression workflow passed; it does not change the outstanding real-browser, network or audio playback limitations.
