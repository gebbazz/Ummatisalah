# UmmahSalah — portable project continuation summary (RP-117)

Checkpoint: 2026-12-05
Latest branch: rp-117-quran-translation-audio-isolation
Base branch: rp-116-prayer-alert-fallback-regression
App version: 2026.12.05-RP117
Service-worker cache: ummahsalah-v117-20261205
Production deployment: not performed.

## RP-117 — Quran Arabic, translation and audio isolation regression
- Added mobile/desktop browser checks with deterministic AlQuran Cloud fixture responses.
- Confirms Arabic and English translation render in distinct paragraph elements and remain unchanged during mocked audio playback.
- Confirms word-sync spans and amber active-word highlighting remain inside Arabic text only; translation contains no Quran word-sync spans.
- Preserves all existing Quran bookmarks, Saad/Yasir floating audio, notification permission/fallback, prayer alert, offline and multi-tab updater coverage.
- App version/cache advanced to 2026.12.05-RP117 / ummahsalah-v117-20261205.
- Initial CI run 47567393126 passed Node but failed Chromium at the Quran stop-control cleanup after single-Ayah playback. Added explicit stop-control visibility assertions and deterministic media stubs that prevent real audio network requests. Latest commit 8f6d29062f02a9247232cd5e3d5ae2a3bdfd34c9: Node job passed; Chromium queued in run 47675389421. RP-117 remains unverified until Chromium passes and the exact-head source ZIP is checked. No merge, deployment or physical-device verification.

## RP-116 — Prayer alert in-app fallback regression
- Added a Node VM test that executes the actual checkPrayerAdhanAlerts scheduler.
- Confirms a due Fajr reminder still invokes the in-app alert toast when browser permission is denied and when the Notification API is unsupported.
- Checks reminder title, mosque name, alert severity and one-shot behavior.
- Preserves RP-115 denied-permission no-repeat, unsupported browser fallback and RP-114 service-worker dispatch coverage.
- App version/cache advanced to 2026.12.05-RP116 / ummahsalah-v116-20261205.
- Final GitHub Actions run 47566606332 passed both jobs on source commit 7ffa4431940c09ddcf61925620e5b33dc6726759.
- Node regression suite: 52/52 passed. The new scheduler test confirms the due Fajr reminder still invokes the in-app alert toast when browser notifications are denied or unsupported.
- Chromium passed mobile/desktop Quran bookmark/audio, permission flow, iPhone guidance, service-worker dispatch, denied/unsupported fallback, offline recovery and multi-tab update tests.
- Final RP-116 source artifact 15951544212 generated from commit 7ffa4431940c09ddcf61925620e5b33dc6726759, downloaded and ZIP integrity checked. Inner ZIP SHA-256: 144798fdd49a4fa4308d0847c243e15a70b5a4b96abe5bfba65a6e1fd092b9aa.
- No merge, production deployment or physical-device verification performed.

## RP-115 — Notification denial and unsupported fallback coverage
- Added Chromium browser test for denied permission: the status explains browser settings, the control reads Blocked, and clicking does not call Notification.requestPermission again.
- Added Chromium browser test for a missing Notification API: status explains unsupported browser notifications, disables the browser-only control and leaves the in-app reminder explanation visible.
- Preserves all RP-114 permission request, iOS Home Screen guidance and controlled service-worker dispatch tests.
- App version/cache advanced to 2026.12.05-RP115 / ummahsalah-v115-20261205.
- Final GitHub Actions run 47565582100 passed both jobs on source commit 08069f2b587b314dc6ef072608391c1ee96e0972.
- Node regression suite: 51/51 passed. Chromium passed mobile/desktop Quran bookmark and floating-player controls, permission click behavior, iPhone Home Screen guidance, service-worker dispatch, denied-permission no-repeat behavior, unsupported API fallback, offline recovery/reconnect and two-tab update handover.
- Final RP-115 source artifact 15951527497 generated from commit 08069f2b587b314dc6ef072608391c1ee96e0972, downloaded and ZIP integrity checked. Inner source ZIP SHA-256: 39dbf6b7ddc2af645666ce0218e7848695a767fc4f965e94c67c49e803511bedb.
- No merge, production deployment or physical-device verification performed.

## RP-114 — Browser notification integration verification
- Added real Chromium browser tests for notification permission behavior.
- Confirms the default permission state does not trigger a prompt on page load.
- Confirms Notification.requestPermission is called only after the explicit Enable Browser Alerts click.
- Simulates iPhone Safari user-agent behavior and verifies Home Screen installation guidance.
- With notification permission granted, verifies the real ServiceWorkerRegistration.showNotification API and confirms the notification through getNotifications.
- Existing mobile/desktop Quran bookmark and audio-player tests, offline recovery/reconnect, and multi-tab updater tests remain in the same browser regression run.
- App version/cache advanced to 2026.12.05-RP114 / ummahsalah-v114-20261205.
- CI pending; no merge, production deployment or physical-device verification performed.

## RP-113 — Browser notification permission UX
- Added localized browser notification permission status across all seven supported languages.
- Added explicit detection for insecure contexts, unsupported Notification API, granted, denied and default permission states.
- Detects iPhone/iPad browser tabs and explains that users must add UmmahSalah to the Home Screen and open the installed app before requesting notification permission.
- Permission is requested only after the user clicks the button; no automatic prompt on page load.
- Denied permission guidance points users to browser site settings; unsupported/insecure states retain in-app toast/chime alerts.
- The interface explicitly says browser notifications are local reminders while UmmahSalah is open, not remote push alerts.
- Added ServiceWorkerRegistration.showNotification delivery for installed-PWA compatibility, with Notification constructor fallback.
- Node regression suite passed 49/49; Chromium passed mobile/desktop Quran bookmarks/player, offline recovery/reconnect and live two-tab update handover.
- GitHub Actions run 47529044553 passed both jobs on commit 4a73d4148668ec96c33e7f76a4489952d93268c2; complete RP-113 source ZIP generated.
- No merge, production deployment or physical-device verification performed.

## RP-112 — Global mosque discovery resilience
- Continued from RP-111 on branch rp-112-global-discovery-resilience, based on rp-111-global-mosque-discovery-quality.
- Nominatim geocoding now has a bounded 12-second timeout and selects the first geocoder result with valid geographic coordinates.
- Geocoder bounding boxes are validated for finite values, geographic limits and correct ordering. Missing, malformed, inverted or unusable bounds fall back to a bounded coordinate-centred rectangle clamped to valid latitude/longitude ranges.
- Coordinate-to-timezone lookup retries one transient failure after a short delay, with a 10-second timeout per attempt. Returned IANA identifiers must still pass Intl.DateTimeFormat validation; the device timezone is never substituted.
- Added Node regressions for malformed/inverted bounds, fallback clamping near geographic edges, invalid coordinates, transient timezone retry success and invalid-zone rejection.
- App version/cache advanced to 2026.12.05-RP112 / ummahsalah-v112-20261205; manifest, version.json, index.html, standalone/embedded worker, tests and CI artifact naming aligned.
- Initial CI attempts exposed stale RP-111 release constants in retained Node and browser tests. Those assertions were updated to RP-112. A subsequent browser run exposed a stale worker-cache name in the multi-tab test fixture; the fixture now simulates RP-110 to RP-112 correctly.
- GitHub Actions run 47528389013 passed both jobs on final source commit 24707bb9325eaa64803f1583e8f0cb5a78716de0.
- Node regression suite: 47/47 passed, including malformed/inverted geocoder bounds, fallback clamping, timezone retry and invalid-zone rejection.
- Chromium passed mobile and desktop Quran bookmark/floating-player regressions, offline app-shell recovery/reconnect and RP-110 to RP-112 live two-tab service-worker handover with exactly one version announcement.
- Complete RP-112 source ZIP generated from the passing commit.
- No merge, production deployment or physical-device verification performed.

## RP-111 — Worldwide mosque discovery quality
- Preserved RP-110 foreground/resume prayer alert recovery, RP-109 mosque-local Adhan reminders, RP-108 timezone fixes, RP-107 multi-tab updater and RP-106 offline-safe service worker.
- Added strict coordinate validation for geocoded places and OpenStreetMap candidates: finite latitude [-90,90] and longitude [-180,180].
- Changed timezone validation to use Intl.DateTimeFormat as the authority; valid identifiers such as UTC and Etc/UTC are accepted even though they do not have a slash. Invalid timezone values remain rejected.
- Added Unicode NFKC mosque-name normalization preserving Arabic and other scripts.
- Added conservative duplicate detection: same normalized named mosque within 150 metres; unnamed records only within 30 metres; checks incoming candidates and existing built-in/saved mosques.
- Candidate ranking prefers named records and then distance from the searched place. The 40-result cap is applied after validation, deduplication and ranking.
- Kept explicit user review and Add action; no result is silently selected.
- Preserved OSM attribution and unverified Iqamah/Jumu'ah schedule messaging. Never invent congregation times or offsets for discovered mosques.
- Added Node regression tests for coordinate bounds, valid/invalid IANA timezones, Unicode name normalization, duplicate candidate/saved-mosque detection, ranking and source wiring.
- Added docs/MOSQUE_DISCOVERY_REQUIREMENTS.md and updated README.
- App version/cache advanced to 2026.12.04-RP111 / ummahsalah-v111-20261204; manifest, version.json, standalone/embedded worker, browser test and CI artifact naming aligned.
- GitHub Actions run 47425534909 passed both jobs on source commit 29ed788e1d6a43b5f59140604c390aa0e09ed936.
- Node regression suite passed 45/45, including coordinate bounds, UTC/Etc timezone acceptance, invalid-zone rejection, Arabic/Latin normalization, duplicate filtering and ranking.
- Chromium passed mobile/desktop Quran/player regressions, offline recovery/reconnect and live two-tab RP-110 to RP-111 handover with exactly one announcement.
- Complete RP-111 source ZIP generated from the tested commit.
- No production deployment, merge or physical-device verification performed.

## RP-110 verified foundation
- Immediate prayer ticker recovery on visible visibilitychange, pageshow, focus and online reconnect.
- Normal one-second tick retains 60-second window; explicit lifecycle recovery allows bounded 300-second catch-up.
- Persisted delivery keys suppress duplicates; recovered messages state the actual scheduled Adhan time.
- GitHub Actions run 47424060399 passed Node 42/42 and Chromium mobile/desktop Quran/player, offline recovery and RP-109 to RP-110 two-tab update.
- Complete RP-110 source ZIP generated.

## RP-109 verified foundation
- Alert Timing 0/10/15 active for mosque-local Adhan reminders; Iqamah mode uses existing exact Iqamah-time path.
- Per-prayer toggles, persisted duplicate keys and tomorrow-Fajr-before-midnight scheduling.
- GitHub Actions run 47416137246 passed Node 39/39 and Chromium mobile/desktop, offline recovery and RP-108 to RP-109 handover.
- Complete RP-109 source ZIP generated.

## RP-108 verified foundation
- Bare GMT/UTC is offset zero independent of device timezone; solar cache includes IANA timezone.
- Node 37/37 passed UTC under simulated UTC-05:00, fractional offsets, Copenhagen/Sydney DST and timezone-specific cache isolation.
- Chromium passed mobile/desktop Quran/player, offline recovery and live two-tab update.

## RP-107 verified foundation
- Web Locks serialize last-seen-version and one-time announcement across tabs where supported; localStorage fallback remains.
- Exactly one canonical SW registration and per-tab controllerchange reload.
- Slow network/cache writes awaited; successful network response retained when CacheStorage write fails.
- Run 47412729550 passed Node 34/34 and Chromium mobile/desktop, offline recovery and two-tab update handover.

## RP-106 verified foundation
- Required app shell cache install, safe failed install, optional icon, awaited cache writes, offline navigation fallback.
- Only UmmahSalah app-shell caches are cleaned; Quran audio/user caches preserved.
- Embedded downloadable worker is String.raw and byte-for-byte parity-tested against sw.js.

## Data and architecture constraints
- Preserve static monolithic application/PWA architecture and all working functionality.
- App settings and Quran bookmarks use localStorage key salam_danmark_state_v1 with window.name fallback.
- Service worker must not modify localStorage/sessionStorage/IndexedDB.
- Quran reciters: Saad al-Ghamdi EveryAyah Ghamadi_40kbps; Yasir al-Dawsari EveryAyah Yasser_Ad-Dussary_128kbps.
- Preserve Quran highlighting/bookmarks, seven translations, reciter controls, floating player, prayer view and mosque features.
- Preserve calculation method, Asr juristic method, high-latitude rule, mosque offsets, Adhan adjustments and verified congregation schedules.
- Mosque-local prayer dates/times must remain separate from device-local date/time.
- A bookmark is a URL, not a separate app copy; service-worker updates apply on the same canonical origin. Separate forks/domains/native APKs are outside this update channel unless integrated.
- Closed/offline/suspended devices cannot be remotely forced to update; they update when they reconnect and launch/resume.
- Live mosque sync requires existing Masjidi API key and Supabase server configuration; never invent or expose credentials.

## Validation status
- RP-111 CI passed on commit 85bf25a57b8b6ef7ab325c41fe160a7e329e5bed; PR #21 remains open/draft. No merge, production deployment or physical-device verification performed.
- Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox manual checks remain future work.

## Next tasks
1. RP-112 is CI-verified; retrieve and verify the final source ZIP artifact for the passing commit.
2. RP-113: review notification permission UX and platform-specific installed-PWA limitations without claiming remote push support.
3. Manually verify Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox.
4. Continue auditing global mosque search relevance and timezone resilience without weakening validation.
5. Preserve PR chain: RP-105 #15 -> RP-106 #16 -> RP-107 #17 -> RP-108 #18 -> RP-109 #19 -> RP-110 #20 -> RP-111 #21 -> RP-112 #22. Do not merge any PR without explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after each milestone.
- Update master continuation prompt, chronological prompt history and portable summary.
- Preserve docs/LOCKED_GLOBAL_AUTO_UPDATE.md, docs/PRAYER_TIMEZONE_REQUIREMENTS.md, docs/PRAYER_ALERT_SCHEDULING.md, docs/MOSQUE_DISCOVERY_REQUIREMENTS.md and all regression tests in every future branch and ZIP.
- Never merge PRs or deploy production without explicit user approval.
