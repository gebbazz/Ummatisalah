# UmmahSalah — portable project continuation summary (RP-112)

Checkpoint: 2026-12-05
Latest branch: rp-112-global-discovery-resilience
Base branch: rp-110-prayer-alert-resume-reliability
App version: 2026.12.05-RP112
Service-worker cache: ummahsalah-v112-20261205
Production deployment: not performed.

## RP-111 — Worldwide mosque discovery quality
- Preserved RP-110 foreground/resume prayer alert recovery, RP-109 mosque-local Adhan reminders, RP-108 timezone fixes, RP-107 multi-tab updater and RP-106 offline-safe service worker.
- Added a 12-second Nominatim geocoding timeout and selects a coordinate-valid result if an earlier geocoder candidate is malformed.
- Added validation for geocoder bounding boxes with bounded, clamped fallback search bounds when input is missing, malformed or inverted.
- Added one bounded retry for transient timezone coordinate lookup failures (10-second timeout per attempt), while still requiring valid IANA timezone identifiers.
- Added RP-112 Node regression coverage for bounding-box fallback/edge clamping and timezone retry/invalid-zone rejection.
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
- RP-111 CI pending; no merge, production deployment or physical-device verification performed.
- Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox manual checks remain future work.

## Next tasks
1. Validate RP-111 Node and Chromium tests; fix failures and regenerate full source ZIP from final passing commit.
2. Review global mosque search result relevance and timezone lookup resilience without weakening validation.
3. Review notification permission UX and platform-specific installed-PWA limitations without claiming remote push support.
4. Manually verify Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox.
5. Preserve PR chain: RP-105 #15 -> RP-106 #16 -> RP-107 #17 -> RP-108 #18 -> RP-109 #19 -> RP-110 #20 -> RP-111 #21. Do not merge any PR without explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after each milestone.
- Update master continuation prompt, chronological prompt history and portable summary.
- Preserve docs/LOCKED_GLOBAL_AUTO_UPDATE.md, docs/PRAYER_TIMEZONE_REQUIREMENTS.md, docs/PRAYER_ALERT_SCHEDULING.md, docs/MOSQUE_DISCOVERY_REQUIREMENTS.md and all regression tests in every future branch and ZIP.
- Never merge PRs or deploy production without explicit user approval.
