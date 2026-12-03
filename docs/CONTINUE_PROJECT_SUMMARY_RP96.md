# UmmahSalah — portable project continuation summary

Checkpoint date: 2026-12-03 (RP-95)  
Latest working RP branch: rp-96-cache-preservation-runtime-fix  
Latest app version in branch: 2026.12.03-RP96  
Repository: https://github.com/gebbazz/Ummatisalah  
Default branch: main  
Production deployment: not performed or verified in this work session.

This document is the handover source for another ChatGPT account or agent. Read it before editing code. The current GitHub branch and actual repository files take precedence over older summaries.

## 1. Immediate resume instructions

1. Open the repository and inspect branches/PRs before changing anything.
2. Start from rp-95-unverified-iqamah-ui, not main, unless the PR dependency chain has since been merged.
3. Inspect the complete source tree and reconcile the RP-91 package architecture with the RP-92 GitHub branch before assuming they are the same build.
4. Continue with the next highest-priority test/fix; do not restart or redesign the app.
5. For every milestone: commit to GitHub, open/update a draft PR, run appropriate tests, generate a complete downloadable RP ZIP here, and update this summary plus the chronological prompt file.
6. Never merge PRs or deploy to the live host without explicit user approval.

## 2. GitHub state verified on 3 December 2026

Repository: gebbazz/Ummatisalah  
Default branch: main  
GitHub permissions returned: admin/maintain/push.

| RP | Branch | PR | Base | Status |
|---|---|---|---|---|
| RP-92 | rp-92/global-mosque-discovery | #1 | main | Open, draft, unmerged |
| RP-93 | rp-93/osm-data-safety-and-filter-refresh | #2 | main | Open, draft, unmerged |
| RP-94 | rp-94-mosque-schedule-provenance | #3 | RP-93 branch | Open, draft, unmerged |

Important dependency note:
- RP-93 was branched from RP-92, but PR #2 currently targets main; therefore its PR diff includes the RP-92 ancestor changes as well as RP-93 changes.
- RP-94 was branched from RP-93 and PR #3 targets the RP-93 branch, so it is intentionally incremental.
- Review/merge order should be RP-92 → RP-93 → RP-94, with PR base retargeting as needed after merges.
- Do not assume GitHub's mergeable field alone means CI or application testing passed.

Branch links:
- RP-92: https://github.com/gebbazz/Ummatisalah/tree/rp-92/global-mosque-discovery
- RP-93: https://github.com/gebbazz/Ummatisalah/tree/rp-93/osm-data-safety-and-filter-refresh
- RP-94: https://github.com/gebbazz/Ummatisalah/tree/rp-94-mosque-schedule-provenance
- RP-95: https://github.com/gebbazz/Ummatisalah/tree/rp-95-unverified-iqamah-ui
- RP-96: https://github.com/gebbazz/Ummatisalah/tree/rp-96-cache-preservation-runtime-fix

## 3. RP-92 — worldwide mosque discovery

RP-92 introduced:
- A worldwide mosque discovery panel in the mosque directory.
- City/area lookup using OpenStreetMap Nominatim.
- Mosque lookup using OpenStreetMap Overpass.
- Candidate result cards, user-controlled Add action and timezone lookup.
- Saved mosque data in the existing local custom mosque list.
- Dynamic country/city filtering and worldwide heading behavior.
- App version and service-worker cache bumped to RP-92.

The RP-92 PR #1 is draft and unmerged. The current branch contains this functionality.

## 4. RP-93 — external data safety and discovery resilience

Changes on RP-93:
- Added escapeHTML() and applied it to externally sourced mosque card text and attributes.
- Validated mosque website links to allow HTTP/HTTPS only, falling back to a safe Google search URL.
- Added fallback Overpass endpoints:
  - https://overpass-api.de/api/interpreter
  - https://overpass.kumi.systems/api/interpreter
  - https://overpass.private.coffee/api/interpreter
- Added a 30-second timeout for Overpass requests.
- Added new discovered city/country options to the filter immediately.
- Bumped app metadata and service-worker cache to RP-93.

Static validation completed:
- All three inline JavaScript blocks parsed successfully.
- Static checks confirmed HTML escaping, URL validation, fallback endpoints, dynamic filter update and RP-93 version strings.

Not verified:
- Live Overpass requests.
- Real Nominatim behavior and public-service rate/CORS behavior.
- Browser/device UI behavior.
- Production hosting.

## 5. RP-94 — schedule provenance and timezone validation

Changes on RP-94:
- Removed the invented default Jumu'ah time of 13:00 for newly discovered OSM mosques.
- Newly discovered mosque records now carry scheduleVerified:false, jumuah:'Not provided' and zero offsets rather than made-up congregation offsets.
- Directory cards show “Congregation schedule: Not verified” for those entries.
- Timezone lookup validates geographic coordinate ranges, adds a 15-second timeout and validates the returned IANA timezone using Intl.DateTimeFormat.
- After adding/selecting a mosque, regional defaults are applied, Aladhan sync is refreshed, state is saved, views are rendered and tick() is called.
- App, manifest, service-worker cache and version metadata bumped to RP-94.

Static validation completed:
- All three inline JavaScript blocks parsed successfully.
- Checks confirmed no invented Jumu'ah default, visible unverified schedule status, timeout/timezone validation and regional refresh calls.

Not verified:
- Live TimeAPI responses.
- Live OSM/Overpass/Nominatim searches.
- Real prayer-time correctness against mosque-authorized schedules.
- Browser/device and PWA behavior.

## 6. Critical architecture/source reconciliation warning

The saved RP-91 master handover describes a modular application with files such as:
- assets/js/app.js
- assets/js/auth-ui.js
- assets/js/quran-floating-controller.js
- assets/js/mosque-search.bundle.js
- provider adapters/UI modules
- Supabase Edge Function/backend and an npm test suite.

However, the RP-92 GitHub PR diff inspected in this session modifies a large monolithic index.html plus sw.js, manifest.json and version.json; its UI includes a 94-mosque directory and embedded JavaScript. This is a material source-lineage discrepancy.

Before the next code change, inspect the repository tree on main, RP-91 source package if available, RP-92 branch and the currently deployed website. Determine whether RP-92 was created from a legacy/alternate branch or whether the RP-91 package was not the actual GitHub base. Do not copy modules between these architectures or assume that all RP-91 tests/features exist in the RP-92 branch. Record the chosen canonical source of truth in a follow-up commit.

## 7. Historical feature and requirement inventory

The project history from RP-17 onward includes:
- Seven-language UI: English, Danish, Arabic, Turkish, Urdu, Swahili and Somali.
- Prayer calculations with multiple calculation methods, Standard/Hanafi Asr, timezone/DST and high-latitude rules.
- Official mosque timetable precedence, including Masjid al-Iman 2026 schedule and source-authorized timetable import.
- Quran Arabic text, translations, Tajweed, bookmarks, reciters, audio player and verse synchronization.
- Quran offline text/audio downloads, library, search, storage estimates and retention controls.
- Qiblah, Hijri/Gregorian calendar, reminders, notifications, habits and assistant UI.
- PWA installation, service-worker update propagation and offline app shell.
- Security headers/CSP work, accessibility and mobile navigation.

Do not infer that every feature is present in the current GitHub RP-92/93/94 tree merely because it appears in the historical RP-91 handover. Verify the actual tree and tests.

## 8. Non-negotiable safety, correctness and product rules

### Prayer and mosque data
- Never invent mosque names, coordinates, prayer times, Iqamah or Jumu'ah times.
- OpenStreetMap supplies location metadata, not authoritative prayer timetables.
- Label calculated Adhan times separately from mosque-verified schedules.
- Keep unverified Iqamah/Jumu'ah explicitly marked as unverified.
- Preserve official Masjid al-Iman timetable and all mosque-authorized schedule records.
- Never overwrite good timetable data on provider error, incomplete payload or stale response.
- Do not scrape private mosque dashboards.
- For Masjidbox, use only mosque-authorized iCal/CSV/Excel feeds; do not claim a public prayer-times API exists.

### Provider credentials and privacy
- Never place Masjidi or other provider API secrets in frontend code, localStorage, GitHub or chat.
- Keep credentials server-side in configured secrets.
- Local discrepancy reports remain local until explicitly exported/shared; never claim automatic submission if none exists.
- Do not clear browser storage as a troubleshooting shortcut.

### Quran integrity
- Never rewrite canonical Quran Arabic text to satisfy a validator.
- Preserve Arabic/translation separation, Tajweed, verse ordering and verse counts.
- Do not bypass Arabic validation to force a chapter to load.
- Do not modify audio recordings without an evidence-backed issue and explicit need.
- Preserve bookmarks, learning progress, cached audio and user preferences.

### Release and deployment honesty
Use precise labels:
- source/static-tested
- mocked-provider-tested
- live-provider-tested
- staging-deployed
- physical-device-tested
- production-deployed

Never upgrade one status to another without evidence. A successful JavaScript syntax parse is not a browser test. A mocked Italy result is not live Italian coverage. A draft PR is not a merged release. A ZIP is not a deployment.

### PWA updates
- Update checks can run on startup, reconnect, foreground/visibility restoration and periodic foreground polling.
- A closed/offline/suspended browser cannot be forcibly awakened or guaranteed to update instantly.
- Cache cleanup must preserve Quran audio caches and unrelated app data.

## 9. Next priorities

1. Reconcile RP-91 modular package and RP-92 monolithic GitHub branch lineage.
2. Obtain/build a complete repository snapshot of RP-94; confirm every required asset, test, backend file and documentation is present.
3. Re-run the actual repository test suite if present; inspect CI status and PR checks.
4. Add focused automated tests for RP-92/93/94 discovery, untrusted OSM names/URLs, duplicate records, timezone failure/timeout, persistence, filter refresh and unverified schedules.
5. Browser-test worldwide discovery with Copenhagen, London, Berlin, Nairobi, Italy and an unmatched city; use live sources only when accessible.
6. Verify timezone and prayer calculations independently; do not represent calculated times as mosque-verified.
7. Test selected mosque changes, refresh/reopen persistence, offline behavior and PWA update behavior.
8. Resolve PR sequencing and prepare review-ready PRs; do not merge without user approval.
9. Only after tests, create the next RP with version/cache consistency and a complete ZIP.
10. Update this summary and the chronological prompt file after every milestone.

## 10. Required deliverables every milestone

Always produce:
1. GitHub branch with source commits.
2. Draft/review PR and link.
3. Complete RP ZIP download in this chat. If only a patch is possible, label it a changeset and do not call it a full project.
4. Updated chronological user prompt history.
5. Updated continuation summary.
6. Honest test report and unresolved limitations.

## 12. Current handover instruction to the next agent

Continue directly from the latest RP-96 branch. First resolve the source-lineage discrepancy between the RP-91 modular application and the RP-92 monolithic GitHub code. Then inspect and test the current mosque-discovery path. Preserve every existing feature and user-data store. Do not merge PRs, deploy, invent schedules, expose secrets or claim live verification without evidence.


## 12. RP-95 — hide unverified congregation times

RP-94 correctly marked OSM congregation data as unverified, but a follow-up review found the prayer cards, Jumu'ah panel and seven-day timetable could still display derived Iqamah values. RP-95:
- Adds localized unverified-schedule wording in all seven supported languages.
- Prayer cards show an unverified label instead of treating calculated Adhan values as Iqamah.
- Jumu'ah khutbah/Iqamah fields do not derive times from placeholder data.
- Seven-day timetable uses placeholders for unverified Iqamah values.
- Directory and timetable subtitle retain the warning.
- Bumps app and service-worker metadata to RP-95.

Static validation: all three inline JavaScript blocks parsed; focused static checks passed for all seven language strings and the guarded Iqamah/Jumu'ah/weekly-table display. Live browser, device, prayer timetable and API tests remain outstanding.

Branch: rp-95-unverified-iqamah-ui  
PR #4: https://github.com/gebbazz/Ummatisalah/pull/4
