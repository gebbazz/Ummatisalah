# UmmahSalah — chronological user prompt and instruction history

Purpose: preserve the user's development instructions and the sequence of priorities so another ChatGPT account or agent can continue without reconstructing the conversation.

Source note: curated from the saved project transcript, prior handover documents, GitHub work and the current conversation. Repeated one-word “continue” messages are grouped by phase. Exact wording is quoted only where it was available; otherwise the intent is summarized.

## 1. RP-16 / RP-17 recovery — 27 November onward

Original request (faithful summary):
“Continue the UmmahSalah localization and prayer-time verification work from RP-16: translate every user-visible string into all supported languages, verify language switching in a browser with no English leftovers, validate prayer schedules against authoritative local mosque timetables across regions and seasonal/timezone changes, and produce incremented downloadable deliverables only when those checks are complete.”

The user supplied the RP-17 web-host-ready project and asked that existing functionality be preserved.

Standing constraints:
- Preserve the existing application, design, data, Quran reader, audio and PWA installation features.
- Do not invent prayer timetable records or replace mosque-published times with estimates.
- Distinguish calculated prayer times from official mosque timetable values.
- Test Standard/Shafi and Hanafi Asr, timezones, DST and seasonal transitions.
- Hold release versioning until meaningful acceptance checks pass.
- Do not claim browser/device/deployment verification unless it actually occurred.

## 2. RP-17 localization, prayer data and continuous development

The user repeatedly said “continue” to authorize the next outstanding development task without asking for confirmation every time.

Exact standing instruction:
“keep on continuing fixing without me asking you to everytime”

The user accepted the ongoing development approach, asked whether work could continue in the background, and agreed to a recurring weekly UmmahSalah development check-in. Clarification: work can proceed during active sessions and scheduled check-ins, not as uninterrupted autonomous editing after a session closes.

Priorities:
- Seven languages: English, Danish, Arabic, Turkish, Urdu, Swahili and Somali.
- Translate visible controls, settings, dynamic messages and notifications.
- Preserve Arabic/Urdu RTL.
- Verify official East London Mosque timetable entries and both Asr conventions.
- Preserve Friday Jumu'ah distinctions.
- Expand source-backed mosque schedule coverage without fabricating missing dates.
- Improve notification scheduling, Quran audio memory management, mobile navigation, accessibility and offline behavior.

## 3. RP-17 security, accessibility and regression phase

Repeated “continue” instructions authorized incremental security and quality work while preserving the existing UI and behavior.

Recorded requests/priorities:
- Add compatible HTTP security headers.
- Remove inline event handlers, inline JavaScript, inline CSS and dynamic inline-style assignments where feasible.
- Investigate replacing the Tailwind browser CDN with a local reproducible build.
- Self-host fonts.
- Prepare strict CSP without breaking existing application behavior.
- Review external API/audio origins.
- Correct invalid HTML structure.
- Improve form labels, ARIA and screen-reader behavior.
- Run functional regression across prayer times, Qiblah, Quran, mosque directory, calendars, dark mode and assistant UI.
- Preserve offline behavior and service-worker asset paths.

Quality rule: when a migration is blocked by unavailable dependencies or testing tools, document the blocker rather than shipping an incomplete replacement.

## 4. RP-17.8 through RP-24 — PWA and offline Quran development

Repeated “continue” prompts authorized incremental development. Priorities included:
- Improve Android PWA installability and iOS Add to Home Screen support.
- Improve offline prayer-time caching.
- Retain Quran audio safely with user-controlled extended retention.
- Download individual Surahs and then all 114 Surahs.
- Provide progress, pause/resume, cancellation and offline library management.
- Add offline Quran text/translation search.
- Measure storage usage and warn users before storage becomes full.
- Preserve bookmarks, audio, user preferences and mosque timetables.

These milestones are historical reports, not a substitute for re-running the current repository test suite.

## 5. RP-72 production-readiness and handover requirement — 2 December 2026

The user requested continued production-readiness work, particularly reliable PWA update propagation and a portable handover prompt.

The saved RP-72 master continuation prompt established:
- Do not restart or redesign the application.
- Use the latest complete project package as the source of truth.
- Preserve all existing functionality and security controls.
- Prioritize safe deployment and automatic app update checks.
- Check for updates at startup, reconnect, foreground/visibility restoration, service-worker update checks and periodic foreground polling.
- Preserve Quran audio caches and unrelated CacheStorage entries when cleaning old app-shell caches.
- Be honest that closed, offline or OS-suspended apps cannot be forcibly awakened or updated instantly worldwide.
- Produce complete downloadable packages and a continuation summary at major milestones.
- Never claim production deployment without evidence.

## 6. RP-78 through RP-82 — authorized mosque data integration

The RP-91 handover records:
- RP-78: Masjidi provider UI and authenticated Supabase Edge Function proxy. Provider key must remain server-side.
- RP-79: mosque-authorized CSV/iCalendar timetable import, locally processed, with explicit timezone and validation.
- RP-80: global mosque text search and coordinate/radius search through Masjidi.
- RP-81: provider timeouts, response retrieval timestamps and stale-response guards.
- RP-82: local-first timetable discrepancy reporting with explicit manual export; no automatic upload.

Requirements:
- Preserve the independent official Masjid al-Iman annual timetable.
- Never overwrite a valid schedule after a failed or incomplete provider response.
- Do not scrape private mosque dashboards.
- Do not put provider keys in frontend code, browser storage, GitHub or chat.
- Distinguish retrieval timestamp from the provider's actual timetable update time.
- Do not claim live provider coverage until real requests have been tested.

## 7. RP-83 through RP-88 — Quran reader and audio corrections

The RP-91 handover records:
- RP-83/RP-84: Quran reader layout and floating player positioning.
- RP-85: Arabic text isolation and safer validation; preserve Tajweed, translations and bookmarks.
- RP-86: Arabic Unicode validator correction for U+0640 tatweel; no manual rewriting of Quran text.
- RP-87: dedicated audio URL mappings for Saad al-Ghamdi and Yasir al-Dawsari.
- RP-88: smoother verse-to-verse audio transitions and non-blocking cache writes.

Project-wide constraint: preserve Quran text and audio integrity; do not alter recitation recordings or bypass validation to make a test pass.

## 8. RP-89 through RP-91 — worldwide mosque discovery

The RP-91 handover records:
- RP-89: account-free discovery, local directory matches and online OpenStreetMap discovery; no automatic timetable import from OSM because OSM does not provide verified prayer schedules.
- RP-90: isolate worldwide search results from the saved directory; avoid stale Denmark results when searching other regions.
- RP-91: bundle discovery code to avoid .mjs MIME/module initialization issues; dynamic heading and Italy/Italia country alias; no fabricated mosque records.

Known limitations at RP-91:
- Live Overpass DNS resolution failed in the development environment.
- Chromium local navigation was blocked by the environment.
- Italy online results were synthetic fixtures in tests, not live verification.
- Official Masjidi schedules still require backend credentials and staging configuration.
- Do not claim global coverage or live deployment without evidence.

## 9. RP-92 — explicit GitHub + ZIP instruction — 3 December 2026

Exact user instruction:
“continue, but i will still like you to generate here as always the Rp -zip files as well, as we proceed, not only the link — keep working directly on github repsitory though”

The user supplied:
- RP-92 branch: https://github.com/gebbazz/Ummatisalah/tree/rp-92/global-mosque-discovery
- RP-92 PR #1: https://github.com/gebbazz/Ummatisalah/pull/1

Standing release workflow:
1. Work directly in the GitHub repository.
2. Use sequential RP branches and commits.
3. Open a pull request for review; do not silently merge or deploy.
4. Generate a downloadable RP ZIP in this chat for every milestone.
5. The ZIP must contain a real project snapshot or a clearly labelled complete changeset; never describe a patch-only ZIP as a full project archive.

## 10. RP-93 — mosque discovery hardening — 3 December 2026

Implemented on branch rp-93/osm-data-safety-and-filter-refresh:
- Escape OSM-derived text before rendering mosque cards.
- Validate external mosque website URLs.
- Add fallback Overpass endpoints and timeouts.
- Refresh the city/country filter after a new mosque is added.
- Update app, manifest, version and service-worker cache to RP-93.

PR #2: https://github.com/gebbazz/Ummatisalah/pull/2

## 11. Handover files explicitly requested — 3 December 2026

Exact user instruction:
“continue, and again continue as well to generate my prompts chronological file, and most important a continue project summary file so that, i can continue in future from any other agent or any other ChatGbt account,from where we left off, from here going forward”

This makes both handover files persistent deliverables. Update them after every meaningful milestone.

## 12. RP-94 — discovered mosque timetable provenance — 3 December 2026

Implemented on branch rp-94-mosque-schedule-provenance:
- Do not assign a made-up 13:00 Jumu'ah time to a newly discovered OSM mosque.
- Mark discovered mosque congregation schedules as unverified.
- Keep calculated Adhan times distinct from verified Iqamah/Jumu'ah times.
- Validate IANA timezone results and apply a 15-second timeout.
- Refresh regional prayer defaults and rendering after mosque selection.
- Bump app/manifest/service-worker/version metadata to RP-94.

PR #3: https://github.com/gebbazz/Ummatisalah/pull/3

## Permanent user instructions for future agents

- Continue from the latest GitHub RP branch and latest complete source package; do not restart.
- Continue fixing outstanding issues without requiring the user to say “continue” after every small task.
- Work directly on GitHub and also generate downloadable RP ZIPs here.
- Generate and update both the chronological prompt history and the portable project summary.
- Preserve all existing app features, user data, official mosque timetables, Quran text/audio, offline storage, security and accessibility.
- Never fabricate prayer times, Iqamah, Jumu'ah, mosque records, API results, tests or deployments.
- Never expose provider credentials.
- Do not merge or deploy without explicit approval.
- State clearly what was source-tested, mocked, live-tested, staging-tested, device-tested and production-deployed.
- Batch work efficiently; avoid unnecessary questions and duplicate unchanged tests.


## 13. RP-95 — hide unverified congregation times — 3 December 2026

A review of RP-94 found that the mosque directory marked a discovered mosque's congregation schedule as unverified, but the main prayer cards and weekly timetable could still display calculated Adhan values as if they were Iqamah values. The Jumu'ah panel could also derive a time from the placeholder value.

RP-95 fixes this by adding localized unverified-schedule wording in all seven supported languages, suppressing unverified Iqamah/Jumu'ah values in the main prayer view and seven-day timetable, and preserving the visible warning in the directory and timetable subtitle.

Branch: rp-95-unverified-iqamah-ui  
PR #4: https://github.com/gebbazz/Ummatisalah/pull/4

Static JavaScript parsing and focused static checks passed. Browser/device/live timetable testing remains outstanding.


## 14. RP-96 — runtime initialization and offline cache preservation — 3 December 2026

A code review of RP-95 identified a temporal-dead-zone bug: the prayer view referenced `congregationVerified` before its `const` initialization. RP-96 moves the declaration before the timetable subtitle uses it.

The review also found broad CacheStorage deletion in both service-worker activation and the in-app version-update check. RP-96 now:
- Deletes only old cache names matching the UmmahSalah app-shell naming convention, including the legacy timestamp suffix.
- Preserves unrelated CacheStorage entries such as Quran audio and user-created caches.
- Removes broad CacheStorage deletion from the version-update path.
- Aligns the downloadable service-worker generator with the safe cache policy.
- Restricts generated service-worker caching to app-shell requests and provides an explicit offline 503 fallback for uncached non-navigation shell assets.
- Corrects the downloadable version metadata to RP-96 and a current timestamp.
- Bumps app, manifest, service-worker and version metadata.

Branch: `rp-96-cache-preservation-runtime-fix`  
PR #5: https://github.com/gebbazz/Ummatisalah/pull/5

Validation:
- All three inline JavaScript blocks parsed successfully.
- The standalone service-worker script parsed successfully.
- Focused static checks passed for declaration order, version consistency, removal of broad cache clearing and app-shell-only cache cleanup.
- A mocked CacheStorage activation test confirmed that old UmmahSalah app-shell caches are removed while Quran audio, user-data and unrelated caches are preserved.
- Added a Node.js built-in regression suite at `tests/service-worker-cache-policy.test.js` covering cache activation, offline navigation fallback, explicit 503 behavior and exclusion of non-app-shell/cross-origin requests.
- Added a GitHub Actions pull-request workflow at `.github/workflows/test.yml` to run the regression suite on Node.js 22.
- Local Node.js test run: 4 tests passed, 0 failed.
- Recursive repository-tree inspection confirmed `main` and RP-95 are monolithic; the separate modular RP-91 package is not in this GitHub repository snapshot.
- GitHub Actions PR workflow completed successfully on the latest RP-96 commit.
- Recursive repository-tree inspections of main and RP-95 confirmed the current GitHub project is monolithic; the modular RP-91 package is not present in this repository snapshot and its separate source remains unlocated.
- Live browser, physical-device, staging and production tests remain outstanding.


## RP-97 — unverified congregation schedule safeguards and provenance audit — 3 December 2026

A source audit found that explicitly unverified OSM-discovered mosque records were already hidden in the main prayer cards, but some secondary surfaces could still expose derived values. RP-97:
- Disables Iqamah arrival alerts, vibration and notification triggers for records marked `scheduleVerified: false`.
- Skips Adhan-to-Iqamah countdown windows for unverified records and keeps the countdown Adhan-based.
- Shows the localized unverified label in the next-prayer Iqamah field and iOS widget.
- Skips Friday Khutbah reminders when the selected mosque's Jumu'ah schedule is explicitly unverified.
- Guards Rafiki's Jumu'ah response and mosque-switch summary against unverified Jumu'ah/Iqamah values.
- Removes the fabricated Khutbah + 25-minute fallback for missing Jumu'ah Iqamah in the prayer view and Rafiki response.
- Adds two source regression tests (six tests total) and a provenance audit document.

Important additional finding: the static `MOSQUES` array contains 147 built-in records and none has an explicit `scheduleVerified` flag. Since existing code treats missing flags as verified, these records are permissively displayed as verified. RP-97 does not blindly flip all 147 records to unverified, because that could suppress mosque-authorized schedules including Masjid Al-Iman and user data. The new audit document requires per-record official source, field coverage, validity period and verification date before migration.

Branch: `rp-97-unverified-iqamah-assistant-guard`  
PR #6: https://github.com/gebbazz/Ummatisalah/pull/6

Static JavaScript syntax parsing passed for all three inline scripts. Six regression tests are included; CI execution is pending at the time of this handover. Browser/device/live timetable and production testing remain outstanding.


## RP-97 validation update

RP-97 adds seven Node.js regression tests, including source assertions for Iqamah countdown/alerts, Rafiki Jumu'ah handling, and the downloadable service-worker version/cache policy. GitHub Actions first exposed an outdated RP-96 cache fixture: the test correctly observed RP-96 as a prior cache after the cache version was bumped. The fixture was corrected to expect removal of RP-96 and preservation of RP-97. Final run passed: https://github.com/gebbazz/Ummatisalah/actions/runs/47167189993.


## RP-98 — restore protected Quran reciter audio mappings (4 December 2026)

Regression found in the RP-97 source: the Quran reciter selector contained neither Saad al-Ghamdi nor Yasir al-Dawsari, and the prior dedicated audio mapping was absent. The general AlQuran Cloud audio flow remained, but these two reciters could not be selected.

RP-98:
- Restores Saad al-Ghamdi using the EveryAyah directory `Ghamadi_40kbps`.
- Restores Yasir al-Dawsari using the EveryAyah directory `Yasser_Ad-Dussary_128kbps`.
- Builds verse MP3 paths from selected Surah and ayah numbers, each zero-padded to three digits.
- Continues using AlQuran Cloud for Arabic and translation payloads; when either custom reciter is selected, a supported Alafasy edition is used only to satisfy the API audio-edition slot and its audio URL is overridden by the dedicated EveryAyah URL.
- Skips Alafasy word-timing segments for these other reciters to avoid inaccurate word highlighting.
- Bumps Quran surah cache namespace to v3 and app/PWA/service-worker metadata to `2026.12.04-RP98` / `ummahsalah-v98-20261204`.
- Adds regression tests for both selector entries, directory mappings, URL resolver, actual URL construction, playback integration, API fallback and timing guard.

Root cause: the RP-97 branch had neither selector entries nor dedicated mappings, and the regression suite did not test that Quran reciter options survived updates.

Validation:
- Three inline JavaScript blocks and standalone `sw.js` pass `node --check`.
- Node.js regression suite: **10 passed, 0 failed**. GitHub Actions run #22 completed successfully: https://github.com/gebbazz/Ummatisalah/actions/runs/47374672186.
- EveryAyah public directory listing includes both reciter folders. Exact MP3 file fetch and browser playback were not verified because outbound DNS/network access was unavailable in this build environment.
- Browser/device playback, offline audio behavior and production deployment remain release gates.


## RP-99 — Quran audio source audit and browser-validation checkpoint — 4 December 2026

The user made the restore-point workflow permanent: after every UmmahSalah development prompt/milestone, provide an incremented downloadable source ZIP and updated master continuation, chronological prompts history and portable project summary. Continue outstanding work without requiring repeated “continue” prompts. Preserve the rule against merging or deploying without explicit approval.

RP-99 continues from the RP-98 branch. A fresh browser-validation attempt was made against the supplied static app using the available Chromium binary. Chromium did not complete startup/rendering in this environment (15-second timeout; no DOM output), and outbound DNS resolution for `everyayah.com` failed. Therefore this is **not** a successful browser or audio playback test.

Source-level validation rerun from the RP-98 working tree:
- Four inline JavaScript blocks: all four pass `node --check`.
- Standalone `sw.js`: passes `node --check`.
- Node.js regression suite: **10 passed, 0 failed**.
- Actual HTTP MP3 requests: blocked by DNS resolution failure for `everyayah.com`; no HTTP status or media decode was obtained.

Independent source audit supports the current EveryAyah directory naming and one-file-per-ayah pattern:
- Saad al-Ghamdi source folder: `Ghamadi_40kbps`; independent mirror catalogue reports 6,347 ayah files and zero files absent from upstream.
- Yasir al-Dawsari source folder: `Yasser_Ad-Dussary_128kbps`; independent mirror catalogue reports 6,350 ayah files and zero files absent from upstream.
- Audio files use `SSSAAA.mp3` naming, with `001001.mp3` representing Al-Fatihah 1:1.
- Independent sources: https://huggingface.co/datasets/Quran-Auido/saad-al-ghamdi-40kbps ; https://huggingface.co/datasets/maqra-project/yasser-ad-dossari-128kbps ; https://allahservants.com/en/listen/saad-ghamdi ; https://allahservants.com/en/listen/yasser-dosari .

This audit does not prove that the EveryAyah origin is currently serving every MP3 or that browser playback succeeds. Do not switch providers based only on a blocked test. Keep the direct EveryAyah mapping in RP-98 pending a real browser/network playback check. The verified mirror metadata may inform a future controlled fallback only after URL, licensing/attribution, CORS, and playback behavior are validated.

RP-99 does not alter app code or Quran text/audio data. It records the verification boundary and adds a repeatable checklist for the next browser-enabled environment. The app's version/cache remains RP-98 because no runtime code was changed.

Next tasks:
1. In a network-enabled browser, select Saad al-Ghamdi and Yasir al-Dawsari and play Al-Fatihah, a medium Surah and a longer Surah.
2. Verify individual verse, full-Surah progression, pause/resume/stop, next/previous verse, and changing reciter while a Surah is loaded.
3. Confirm no Alafasy word timings/highlighting are applied to the two EveryAyah reciters.
4. Verify Quran localStorage/cache retention, bookmarks and offline behavior across an RP update.
5. Continue real-browser prayer view and CacheStorage/offline tests; then mosque discovery/timezone validation.
6. Keep PRs draft/unmerged and production undeployed until the user explicitly approves.


RP-99 CI validation update: GitHub Actions pull-request workflow run #26 completed successfully on the RP-99 head commit (https://github.com/gebbazz/Ummatisalah/actions/runs/47377204162). This confirms the configured Node.js regression workflow passed; it does not change the outstanding real-browser, network or audio playback limitations.


## RP-100 — Restore floating Quran player for all reciters

User-confirmed acceptance: Saad al-Ghamdi and Yasir al-Dawsari audio both work in the user's browser. Preserve their current EveryAyah mappings exactly; do not change their URLs or reciter selection. The user then reported that the floating Quran audio player disappeared after the RP-98 reciter correction.

Root cause: the floating controller monkey-patched HTMLMediaElement.prototype.play and only attached listeners when audio.src contained islamic.network, alquran or quran. The RP-98 dedicated audio URLs use everyayah.com, so those working audio elements were ignored. The floating UI markup was still present; its event detection was incompatible with the newly added provider.

RP-100 changes:
- Adds a single createQuranAudio(url) factory and uses it for both full-Surah playlist audio and single-Ayah playback.
- Dispatches quran:audio-created immediately after assigning the active audio element and before playback starts.
- Replaces global HTMLMediaElement.prototype.play monkey-patching and hostname filtering with direct play, pause, ended and error listeners on the actual active Quran audio element.
- Keeps the controller bound to the current audio element when the next Ayah is created.
- Emits quran:stop from stopFullSurah() so stopping from the main controls also dismisses the floating controller.
- Adds regression tests for both audio creation paths, provider-independent event binding, the stop lifecycle and retention of both EveryAyah reciters.
- Updates app, manifest, service worker, generated service-worker source and version metadata to 2026.12.04-RP100 / ummahsalah-v100-20261204.
- CI now runs every Node.js regression test file and packages the RP-100 source snapshot.

Validation completed locally: 12 Node.js tests passed, 0 failed; four inline JavaScript blocks and standalone sw.js pass node --check. This is source/static and unit-harness validation. A real browser UI test remains pending; the previous Chromium attempt timed out. User confirmation establishes that the two reciter audio sources work in their browser, but does not by itself verify the newly restored floating controller.

Branch: rp-100-quran-floating-player-regression-fix (based on rp-99-browser-validation-and-audio-source-audit). Draft PR and CI status must be verified after push. Do not merge or deploy without approval.

Next tasks: verify the floating controller visually on desktop/mobile while playing each reciter; test single Ayah/full Surah, pause/resume, next/previous, stop, auto-advance, switching reciters and scrolling; then continue PWA CacheStorage/offline and mosque/timezone release tests.


## RP-101 — Floating Quran player behavior-level regression test — 4 December 2026

RP-101 is a test-only milestone based on RP-100. It adds a VM harness that executes the actual floating-controller IIFE with fake DOM and audio objects. The test verifies provider-independent EveryAyah event binding, the floating bar becoming visible on play, play-icon state after pause, and the bar hiding after quran:stop. Runtime app code and both user-confirmed reciter mappings remain unchanged from RP-100. Local suite: 13 passed, 0 failed; four inline JS blocks and standalone sw.js pass node --check. Chromium headless timed out after 22 seconds without DOM output, so actual browser rendering remains unverified. The user requested restoration of the floating Quran player, prevention of recurrence and continued project work.


## RP-102 — Quran verse highlighting and chapter/verse bookmarks (4 December 2026)

User request: “Before you continue, make it possible to highlight a verse and bookmark it, the default now is to bookmark a chapter, make the option to bookmark either, a highlighted verse or chapter, when done continue, make sure it does not corrupt any existing features on the Quran interface.”

Implementation recorded:
- Added a dedicated per-Ayah Highlight control, independent of word-level playback seeking. Added translations for highlight/bookmark controls and feedback in all seven supported languages.
- Made the main bookmark button context-aware: highlighted verse => bookmark that Ayah; no highlighted verse => bookmark the chapter.
- Preserved legacy chapter bookmark records { num, label }; verse records are separately typed { type: 'verse', num, ayah, label }.
- Added mixed bookmark list/dropdown support, removal, clear-all, and navigation that loads the correct Surah, restores the verse highlight and scrolls to the Ayah.
- Kept the RP-100 floating Quran player, reciter source mappings, audio, word timing and playback behavior unchanged.
- Bumped app/PWA/service-worker cache metadata to RP-102 while retaining safe app-shell-only cache cleanup.

Validation: local Node regression suite reports 20 passing tests; four inline scripts and standalone service worker pass syntax checks; JSON metadata parses. Real-browser visual verification remains outstanding. No merge or deployment without explicit approval.








## 14. RP-103 — Chromium regression for Quran verse bookmarks — 4 December 2026

Added `tests/browser/quran-bookmarks.playwright.cjs` and a separate Playwright/Chromium Actions job. Tests mobile 390x844 and desktop 1365x900 through a local static server, mocked Quran API responses and deterministic Tailwind bootstrap. Coverage: legacy chapter bookmark compatibility, per-verse highlighting, context-aware verse/chapter bookmarks, Surah navigation, highlight restoration, localStorage persistence after reload, individual removal, clear-all and uncaught page errors.

Initial runs found two test-fixture/environment issues and were corrected: pin browser job to Ubuntu 24.04 because Ubuntu latest resolved to 26.04 unsupported by Playwright 1.56.1; seed localStorage only once and stub the Tailwind bootstrap rather than aborting it. GitHub Actions run 47389877889 completed successfully: both service-worker-tests and quran-browser-regression passed, with explicit mobile and desktop PASS log lines. API responses are mocked; live API/audio, physical devices and production deployment remain unverified. RP-103 is test infrastructure only and app runtime remains RP-102. Do not merge or deploy without explicit approval.




## 15. RP-104 — Fix floating Quran player word-highlight selector — 4 December 2026

RP-103 Chromium test extended to both confirmed EveryAyah reciters and verified floating-player activation, next Ayah, pause/resume and stop on mobile and desktop. All player interactions passed; the final page-error assertion exposed a DOMException from the selector .quran-word.bg-amber-300/75.

RP-104 changed the selector to .quran-word[class~="bg-amber-300/75"], added a Node regression assertion, and bumped app/PWA/service-worker metadata to 2026.12.04-RP104 / ummahsalah-v104-20261204. Cache cleanup remains app-shell-only. GitHub Actions run 47392616837 passed both service-worker-tests and quran-browser-regression, with explicit mobile and desktop PASS logs including both reciters' floating-player controls. Actual live audio playback, physical devices and production deployment remain unverified. No merge or deployment without explicit approval.


## 16. RP-105 — Permanent global automatic update manager — 4 December 2026

User requested that all installed PWAs, saved bookmarks and browser-stored UmmahSalah instances globally receive automatic updates and show a popup with the updated version. Replaced three overlapping update mechanisms with one canonical installAppUpdateManager(). It registers the service worker once with updateViaCache:none; checks on launch, foreground visibility, network reconnection, persisted pageshow and every 15 minutes while visible; relies on skipWaiting/clients.claim; and reloads each active client once on controllerchange. After the new app version loads, a localStorage-backed version comparison displays a one-time accessible dialog with exact version and Continue button.

Updated sw.js, embedded worker source in index.html, version.json, manifest.json and CI source ZIP artifact naming to RP-105 / ummahsalah-v105-20261204. Added Node regression tests and README documentation. Added docs/LOCKED_GLOBAL_AUTO_UPDATE.md as a permanent requirement: every future branch and ZIP must retain the updater, documentation and regression tests; no duplicate updater; release versions and caches remain aligned. Offline or closed devices update when they reconnect and next launch/resume; a web app cannot remotely update a permanently offline/closed device. Updates are global only after publication to the canonical HTTPS hosting origin. No production deployment or PR merge without explicit user approval.


## 17. RP-106 — Cross-device update reliability and offline recovery — 4 December 2026

Continued from RP-105 global updater branch. Kept the permanent global updater, one-time popup, version persistence, single service-worker registration and all prior regression coverage. Hardened service-worker install so the required app shell (./, index.html, manifest.json, version.json) must be cached successfully before the new worker can install/activate; a failed required-shell install rejects and leaves the prior active worker/cache available. Optional icon caching remains best-effort. Fetch handling now awaits app-shell cache writes before resolving a successful network response, while cache-write failures do not suppress the network response. Offline navigation uses exact cached request and then cached index.html. Cleanup remains limited to previous UmmahSalah app-shell cache names, preserving Quran audio and user-owned caches.

Aligned sw.js and the generated downloadable worker using String.raw to preserve regex escapes; added exact byte-for-byte worker parity test. Updated app-version meta tag, APP_VERSION, manifest.json, version.json and cache key to 2026.12.04-RP106 / ummahsalah-v106-20261204. Added six Node service-worker lifecycle tests and a Chromium offline/reconnect test checking the cached app shell and localStorage-backed Quran bookmark persistence. Permanent update lock extended with atomic install and data-preservation rules. GitHub Actions run 47408904509 passed both jobs. Node suite passed 31/31; Chromium passed mobile and desktop regressions plus offline app-shell recovery, Quran bookmark persistence and reconnect. Full RP-106 source ZIP generated. No production deployment, merge or physical device verification performed.


## 18. RP-107 — Multi-tab update synchronization and slow-network reliability — 4 December 2026

Continued from the RP-106 offline-reliability branch. Preserved the single canonical global service-worker update manager and permanent lock. Added Web Locks serialization around last-seen-version storage and the one-time update announcement so tabs in a shared browser profile that reload simultaneously should not show duplicate update dialogs; unsupported browsers retain the synchronous localStorage fallback. Kept one service-worker registration and one controllerchange reload per controlled tab. Advanced app version to 2026.12.04-RP107 and cache to ummahsalah-v107-20261204, aligning app-version metadata, manifest, version.json, embedded String.raw worker, sw.js and CI ZIP naming.

Added Node regression coverage for Web Locks serialization, delayed network/cache writes, and successful network fallback when CacheStorage writes fail. Added a Chromium two-tab live update test: both tabs start on RP-106, RP-107 worker/app shell is published while both remain open, registration.update() is triggered, both tabs must reload on RP-107, exactly one update announcement must appear across the shared profile, and Quran bookmarks must persist in both tabs. RP-106 offline recovery regression remains. Updated README and permanent update lock. GitHub Actions run 47412068659 passed both jobs. Node suite passed 34/34. Chromium passed mobile and desktop Quran/player tests, offline app-shell recovery and reconnect, and the live two-tab RP-106 to RP-107 handover; both tabs reloaded, exactly one update announcement appeared, and bookmarks persisted in both. The documentation-inclusive final run 47412386681 also passed both jobs, and its complete RP-107 source ZIP artifact was generated. No merge, production deployment or physical-device verification performed.


## 19. RP-108 — Prayer-time timezone reliability — 4 December 2026

Continued from RP-107 on branch rp-108-timezone-prayer-validation. Inspected the global timezone offset and solar prayer calculation helpers. Found that Intl.DateTimeFormat can represent UTC as bare "GMT"; the existing GMT±offset regex did not match that output and could fall back to the device's own timezone, which is wrong when the selected mosque is in UTC. Updated the helper to explicitly return zero for bare GMT/UTC. Added the IANA timezone identifier to the solar calculation cache key to prevent reuse of a result for a different timezone when date, coordinates, method and Asr inputs match.

Advanced app metadata and app-shell cache to 2026.12.04-RP108 / ummahsalah-v108-20261204. Added Node regression coverage for UTC while simulating a UTC-05:00 device, fractional offsets (Kathmandu, Kolkata, Newfoundland), Copenhagen and Sydney seasonal offsets, DST state in both hemispheres, and same-coordinate/date cache separation for UTC versus Asia/Kolkata (330-minute difference). Added RP-108 metadata and embedded/standalone worker parity checks. Added docs/PRAYER_TIMEZONE_REQUIREMENTS.md and updated README. Final GitHub Actions run 47414597955 passed Node and Chromium jobs on commit 82c7b082ac9f8fd67bcacd45cc22e46e514a3a2b. Node 37/37 passed, including timezone/DST/cache tests. Chromium passed mobile/desktop Quran/player, offline recovery and live two-tab RP-107 to RP-108 handover with exactly one announcement. Complete RP-108 source ZIP generated from the tested commit. No merge, production deployment or physical-device verification performed.


## 20. RP-109 — Functional mosque-local prayer alert scheduling — 4 December 2026

Continued from RP-108 on branch rp-109-prayer-alert-scheduling. Audited the notification preferences and found that state.alertLead was saved by the Alert Timing selector but never read by the live ticker. Added checkPrayerAdhanAlerts() and invoked it from tick(). The 0/10/15 settings now trigger enabled Fajr, Dhuhr, Asr, Maghrib and Isha reminders at Adhan time or the selected number of minutes before, using the selected mosque's local prayer schedule. The Iqamah option suppresses the separate Adhan lead alert and leaves the existing exact Iqamah-time alert path active. Per-prayer toggles are respected. Delivered alert keys are persisted in app state to suppress duplicate reminders across repeated ticks/reloads. The scheduler evaluates tomorrow's schedule to support a tomorrow Fajr at 00:10 with a 15-minute lead, which must be alerted at 23:55 on the preceding mosque-local date. Browser Notification is used only with granted permission; in-app toast remains available otherwise. This is foreground/in-app scheduling only, not remote push delivery for closed or suspended apps.

Added Node tests for selected lead timing, duplicate suppression, midnight rollover, Iqamah mode, disabled toggles and live ticker integration. Advanced version/cache to 2026.12.04-RP109 / ummahsalah-v109-20261204, updated manifest, standalone and embedded service worker, browser update regression and CI artifact naming. Added docs/PRAYER_ALERT_SCHEDULING.md and updated README. GitHub Actions run 47415855978 passed both Node and Chromium jobs on commit f3d3c2b64a4b3b2a3cd5620a07063fd46ff2e407. Node 39/39 passed, including Adhan lead timing, duplicate suppression, midnight rollover, Iqamah mode and disabled toggles. Chromium passed mobile/desktop Quran/player, offline recovery and live two-tab RP-108 to RP-109 handover with exactly one announcement. Complete RP-109 source ZIP generated from tested commit. No merge, production deployment or physical-device verification performed.


## 21. RP-110 — Prayer alert foreground/resume reliability — 4 December 2026

Continued from RP-109 on branch rp-110-prayer-alert-resume-reliability. Added an immediate prayer ticker recovery check when the page becomes visible, returns via pageshow, regains focus, or reconnects online. Ordinary one-second foreground ticks retain the one-minute reminder window. Lifecycle recovery uses a bounded five-minute catch-up window so reminders are not silently lost after a short period of browser timer suspension/throttling. The persisted mosque/date/prayer/lead keys still suppress duplicate notifications across repeated lifecycle events and reloads. A recovered delayed reminder now reports the actual scheduled Adhan clock time instead of falsely saying the Adhan is happening now or still 10/15 minutes away. Hidden pages skip recovery; a try/finally flag ensures only the immediate recovery tick gets the larger grace window.

Added Node tests for normal-tick cutoff vs five-minute recovery, duplicate suppression, accurate delayed message, hidden-page suppression, visibility/pageshow/focus/online event wiring and RP-110 metadata/worker parity. Advanced app version/cache to 2026.12.04-RP110 / ummahsalah-v110-20261204, aligned manifest, version metadata, standalone/embedded worker, browser multi-tab regression and CI artifact naming. Updated the permanent auto-update lock version, prayer-alert requirements and README. GitHub Actions run 47423666632 passed both Node and Chromium jobs on commit 9609c2585b55a2b1630a86ff6da7fe4d268d44b2. Node 42/42 passed, including bounded recovery, normal-tick cutoff, lifecycle event wiring, duplicate suppression and delayed-message accuracy. Chromium passed mobile/desktop Quran/player, offline recovery and live two-tab RP-109 to RP-110 handover with exactly one announcement. Complete RP-110 source ZIP generated from tested commit. No merge, production deployment or physical-device verification performed.


## 22. RP-111 — Worldwide mosque discovery quality — 4 December 2026

Continued from RP-110 on branch rp-111-global-mosque-discovery-quality. Audited the OpenStreetMap/Nominatim global mosque search and found overly strict timezone validation (requiring a slash) that rejected valid IANA identifiers such as UTC, plus no geographic deduplication across distinct OSM node/way records and no relevance ranking before the 40-result cap. Added coordinate validation (finite latitude [-90,90], longitude [-180,180]) for geocoded locations and OSM candidates. Timezone identifiers are now validated by Intl.DateTimeFormat itself, accepting UTC/Etc names without slash while rejecting invalid zones. Added Unicode NFKC name normalization with Unicode letter/number classes for Arabic and other scripts. Added conservative duplicate filtering for same normalized named mosque within 150m and unnamed records within 30m, including checks against built-in/saved mosques. Results now prefer named records and then rank by distance from the searched place before the 40-result cap. The user still explicitly inspects and adds each result; OpenStreetMap attribution and unverified Iqamah/Jumu'ah messaging remain. Added Node tests for coordinate bounds, valid/invalid zones, Latin/Arabic name normalization, candidate and saved-mosque deduplication, ranking and search source wiring. Added docs/MOSQUE_DISCOVERY_REQUIREMENTS.md and updated README. Advanced app version/cache to 2026.12.04-RP111 / ummahsalah-v111-20261204. GitHub Actions run 47425534909 passed both Node and Chromium jobs on commit 29ed788e1d6a43b5f59140604c390aa0e09ed936. Node 45/45 passed coordinate/timezone/Unicode/deduplication/ranking tests. Chromium passed mobile/desktop Quran/player, offline recovery and live two-tab RP-110 to RP-111 handover with exactly one announcement. Complete RP-111 source ZIP generated from tested commit. No merge, production deployment or physical-device verification performed.


## RP-118 — Browser notification probe isolation — 6 December 2026

The RP-117 GitHub Actions run 47675512237 completed with the Node regression job passing and the Chromium browser job failing in the granted-notification test. The browser test recorded two calls to ServiceWorkerRegistration.showNotification where it expected one. Inspection of the application shows that a due prayer reminder can legitimately invoke the notification API before the test's explicit probe. The previous assertion incorrectly assumed the call list was empty at probe start.

RP-118 creates a development branch from RP-117 and changes only the browser test: record the call-list length immediately before the explicit probe, invoke showNotification, and assert exactly one additional call with the expected title and tag. This preserves application behavior and retains a meaningful assertion. CI artifact naming is advanced to RP-118. No app runtime code, prayer alert behavior, notification UX, release version, service-worker cache, merge or deployment is changed.

Validation status at branch creation: prior RP-117 run Node job passed; browser job failed only at the absolute notification-call count assertion after mobile/desktop Quran bookmark/player and notification permission/iOS guidance checks passed. RP-118 full CI is pending.


## RP-119 — Opt-in live Quran reciter source smoke test — 6 December 2026

The regular Playwright suite uses deterministic audio/API fixtures and cannot prove that the external EveryAyah host currently returns valid MP3 bytes. RP-119 adds a separate manual-only GitHub Actions workflow and a Node.js script that requests only the first 4 KB of Al-Fatihah 1:1 for Saad al-Ghamdi and Yasir al-Dawsari. The script uses a 15-second timeout, accepts HTTP 200/206, rejects obvious HTML/JSON error bodies, requires a minimum response prefix and checks for an ID3 tag or MPEG frame sync. It cancels the stream after reading the short prefix rather than downloading a full recording.

Added unit tests for ID3 and MPEG frame signatures and rejection of arbitrary/HTML data. Standard PR CI remains independent of the external audio provider. The live workflow is manual-only and has not yet been run; no live provider availability or audible playback is claimed. No runtime app code or release metadata changes.

Next: pass standard Node/Chromium CI, manually run the live audio smoke workflow, then verify actual browser/device playback for both reciters. Keep PRs unmerged and do not deploy without explicit approval.


RP-119 standard CI validation update: GitHub Actions run #171 / 47687391224 passed both the Node.js regression and Chromium mobile/desktop jobs on commit 285441a4f98777d416eab27c7645528227f6943d. The new parser tests passed. Complete source artifact 16003905672 was downloaded and ZIP integrity checked. The manual-only live EveryAyah workflow has not been dispatched, so live endpoint availability and audible playback remain unverified.


RP-119 follow-up CI: after the handover/readiness documents were updated, GitHub Actions run #174 / 47687565372 passed both Node and Chromium jobs on commit eb3c6611bcec5790b3e416037f57b104f4ee3c78. Complete source artifact 16002894455 was downloaded and ZIP integrity checked. The manual live audio workflow remains undispatched.

## RP-154 — Official timetable restoration, version visibility and notification presentation (2026-12-11)

**User request:** Implement the recommended local-mosque prayer-time synchronization and app update/version popup improvements, simplify the notification graphic, and test the changes without breaking existing features.

**Work completed:**
- Restored the user-supplied Masjid Al-Iman (Amager) 2026 annual timetable from the earlier RP-76/RP-79 restore packages. All 365 dates and 12 Adhan/Iqamah/Sunrise fields are retained in `assets/data/masjid-al-iman-2026.json` and embedded in `index.html` for standalone/offline operation.
- Added verified official timetable precedence for mosque ID `al-iman-cphs` for the 2026 date range. Existing calculated fallback remains for dates without a verified row and other mosques.
- Fixed bare GMT/UTC offset parsing using `Intl.DateTimeFormat.formatToParts()`.
- Added a persistent version badge and click-to-view current-version dialog; preserved the automatic update manager and one-time changed-version popup.
- Removed forced icon/image artwork from background push notifications to simplify iOS rendering.
- Aligned app, manifest, version, service worker and embedded worker to `2026.12.11-RP154` / `ummahsalah-v154-20261211`.

**Verification:** 128 Node tests passed, 0 failed. Timetable row count, all 12 fields, timezone zero-offset behavior, version metadata, notification options and service-worker parity are covered. Physical iPhone lock-screen appearance and Playwright browser automation remain unverified. No production merge or deployment was performed.

**Provider dependency:** Local Al-Iman timetable is restored. Global synchronization for other mosques still requires a Masjidi production API key stored server-side and a confirmed provider mosque ID. Masjidbox currently states that it has no public prayer-times API; mosque-provided iCal/CSV exports are the supported alternative.

**Next milestones:** RP-155 secure Cloudflare/Masjidi proxy and key setup; RP-156 provider search and source-aware official times with safe fallback; RP-157 browser/device acceptance and release readiness. Production deployment remains approval-gated.

## RP-161 — Prayer schedule architecture and offline resilience (2026-12-13)

Continued development while Masjidi's promised API documentation, dedicated key and cooperation proposal are pending. Extended the provider-neutral data layer with a versioned daily schedule snapshot contract that keeps Adhan, Iqamah, Sunrise and Jumu'ah fields separate. Added strict mosque/date/IANA timezone/time validation, explicit source provenance and fail-closed verification evidence. Added authority-aware merge/selection so verified local-official schedules remain ahead of unverified provider data and snapshots cannot cross mosque/date/timezone boundaries. Added namespaced local-storage cache helpers that retain offline snapshots and label them fresh or stale; corrupt or invalid data is ignored without deleting the previous saved record. Fixed legacy merge behavior for schedules marked verified through scheduleStatus even if the legacy boolean flag is absent. Masjid Al-Iman's supplied 2026 annual timetable remains unchanged and embedded offline. Updated app/manifest/version/service worker to 2026.12.13-RP161 / ummahsalah-v161-20261213. No Masjidi schema mapping, live provider request, secret change, production D1 migration, mosque update, merge or deployment is performed. CI is required to validate all Node tests, Worker checks and existing Chromium regression.


## RP-162 — Schedule source UI and safe cache consumption (2026-12-13)

Added a schedule-source status row to the prayer timetable. The embedded official local timetable remains first priority and is never overridden by a cached provider record. For other mosques, the frontend can consume RP-161 canonical snapshots only when mosque ID, timezone, source type and required Adhan values pass validation. Fresh snapshots may be used online/offline; stale snapshots are ignored while online and used offline only with an explicit warning. Unverified cached schedules are labelled unverified and their Iqamah/Jumu'ah values are not presented as verified. The seven-day timetable checks each date's verification status independently. The current integration is read-only; provider cache writes wait for Masjidi's actual documentation and an authorized real response. The official Al-Iman 2026 timetable remains unchanged; tests assert 13 December Fajr is still 06:10. App version/cache advanced to RP-162.


### RP-162 final validation (2026-12-13)
GitHub Actions run #322 (ID 49147886768, attempt 1) passed on commit 9509908cda1a34897af09cb0d0da51ff056c4eae. Worker type-check/dry-run and local Worker/D1 integration passed; Node regression completed with 156/156 tests passing; the complete Chromium browser regression passed, including the RP-162 schedule-cache UI, Al-Iman official timetable priority, stale/fresh cache paths, PWA/offline, Quran bookmark persistence, RP-161-to-RP-162 update handover, multi-profile isolation and push opt-in/opt-out. PR #60 remains draft and unmerged; no deployment or production data changes were made.


RP-162 documentation handover was committed as 9509908cda1a34897af09cb0d0da51ff056c4eae; GitHub Actions run #322 (ID 49147886768) passed both required jobs on that final branch head.


## RP-168K — Mobile horizontal-overflow diagnostic (2026-12-14)

- Added a page-wide Chromium diagnostic to PR #62, based on the complete RP-168J source.
- Tested 1440, 1024, 768, 430, 414, 390, 375, 360 and 320 CSS-pixel viewports.
- At every viewport, document scroll width and body scroll width equalled the viewport; root overflow was 0px.
- No uncontained visible out-of-bounds elements or browser page errors were found.
- The mobile navigation and seven-day timetable have descendants extending beyond their visible boxes, but they are correctly contained by their intentional horizontal-scroll wrappers; neither increases document width.
- Earlier RP-168I measurement of 471px document width at 390px viewport could not be reproduced on the complete RP-168J source. The historical cause remains unknown because the RP-168I archive was incomplete and the exact previous environment is unavailable.
- GitHub Actions run #326 passed both jobs: https://github.com/gebbazz/Ummatisalah/actions/runs/49394618939
- Diagnostic artifact: `RP-168K-Mobile-Overflow-Diagnostic`, containing JSON and nine viewport screenshots.
- Added a root-overflow assertion to the diagnostic browser test. No app CSS/markup, version/cache key, Worker, D1 or credentials changed.
- PR #62 remains draft/unmerged. No production deployment.
- Next: RP-168L broader release-readiness and physical-device reproduction if the user still sees the issue.


## RP-169A — Masjidi API contract analysis (2026-12-14)

- Reviewed official Masjidi API documentation at https://api.masjidiapp.cc/.
- Confirmed documented base URL https://api.masjidiapp.cc/v2, REST/JSON, required apikey header, numeric masjid IDs and YYYY-MM-DD date format.
- Confirmed directory search, mosque profile/settings, salah settings, iqamah configuration and daily/monthly/yearly prayer/Iqamah endpoints.
- Inspected complete RP-168K GitHub candidate: RP-155 already provides secure Worker-side GET-only proxy routes for directory search and daily combined timetable. The optional MASJIDI_API_KEY is a Worker secret binding and is not set in repository config. Proxy has timeout, size limit, JSON/input validation, D1 rate limits and generic error handling.
- RP-156 already provides canonical provider-neutral schedule normalization, provenance, timezone validation and local-official precedence.
- No actual response schemas were captured; no field mapping is guessed. No live API call, demo key use, API key setup, secret change, Worker/D1 mutation, deployment or merge.
- Next RP-169B: obtain dedicated key and written read-only usage confirmation; confirm quotas/caching/timezone/schema; capture authorized response in isolated staging; verify Masjid Al-Iman record before mapping.
