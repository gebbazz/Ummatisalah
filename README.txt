========================================================================
UMMAHSALAH — GLOBAL ISLAMIC PRAYER TIMES, QIBLAH, QURAN & HABITS APP
========================================================================

ABOUT UMMAHSALAH
----------------
RP-159 CONSOLIDATED PROVIDER DATA & OWNER-CONTROLLED RELEASE
- Added provider-neutral mosque/event data contracts while Masjidi update API documentation and a dedicated key are pending.
- Directory verification and prayer-schedule verification are separate; provider records are unverified unless explicit scoped evidence is supplied.
- Unverified provider data cannot overwrite existing local-official records or verified schedules.
- External publishing requires mosque-specific consent with an explicit scope and named authorizer. Community events remain drafts until mosque-specific approval.
- OSM-discovered and manually entered mosques are explicitly marked unverified; no Iqamah/Jumu’ah times are fabricated.
- Mosque cards distinguish the official local Al-Iman timetable from calculated prayer times.
- Data-layer script is precached for offline use; standalone sw.js is the only canonical service worker.
- The in-app installation modal no longer exposes source-code exports or third-party publishing instructions.
- CONTRIBUTING.md documents owner approval for repository changes, releases, deployments and secrets.
- App version/cache: 2026.12.13-RP159 / ummahsalah-v159-20261213.
- No Masjid Al-Iman onboarding, external data submission, merge or production deployment was performed.

RP-154 OFFICIAL MOSQUE TIMETABLE, VERSION DISPLAY & NOTIFICATION PRESENTATION
- Restored the user-supplied Masjid Al-Iman (Amager) annual 2026 timetable with all 365 dates and separate Adhan/Iqamah values. Exact verified entries take precedence over calculated times for this mosque during 2026; the normalized archive is assets/data/masjid-al-iman-2026.json.
- The timetable is embedded in index.html so the normal three-file PWA shell remains standalone and offline-capable.
- Added a persistent current-version badge in the header. Tapping it opens version information; the automatic update popup remains for changed releases.
- Fixed bare GMT/UTC offset parsing so zero-offset zones do not inherit the device timezone.
- Removed forced large notification icon/image artwork to simplify push notification presentation on iOS. Physical-device visual confirmation remains pending.
- App version/cache: 2026.12.11-RP154 / ummahsalah-v154-20261211.
- Automated Node suite: 128 passed, 0 failed. No production deployment or merge was performed.
- Global synchronization for other mosques remains a separate provider milestone. Masjidi requires a free production API key stored server-side; Masjidbox currently has no public prayer-times API.

UmmahSalah is a fast, 100% offline-capable, zero-API-cost Islamic
companion web application built for Denmark, the UK, East Africa, and
Muslim communities worldwide.

KEY FEATURES
------------
1. 67+ Verified Mosques Worldwide (Adhan & Iqamah)
   - Denmark: Copenhagen & outskirts (Masjid Al-Iman, Wakf, Imam Malik,
     Hamad Bin Khalifa, Minhaj-ul-Quran, etc.), Korsor, Roskilde, Koge,
     Aarhus, Odense, Aalborg, Esbjerg, Vejle, Horsens, Herning.
   - United Kingdom: Luton Islamic Centre, East London Mosque.
   - East Africa: Kenya (Mombasa, Nairobi, Malindi, Lamu), Tanzania
     (Tanga, Dar es Salaam, Arusha), Uganda (Kampala, Jinja), Burundi
     (Bujumbura), Rwanda (Kigali).
   - World Mosques: Makkah, Madinah, Paris, Berlin, Stockholm, Oslo,
     Istanbul, Cairo, New York, Los Angeles, San Francisco, Toronto,
     Sydney, Jakarta.
   - Includes 1-click Website links, Google Maps links, Favorites saving,
     and per-mosque Adhan (+/- min) & Iqamah & Jumu'ah Time Wheel editor.

2. Local Astronomical Math & Smart Auto-Detection ($0 API Cost)
   - Calculates all prayer times and Qiblah bearings locally on your
     device with automatic Daylight Saving Time (DST) and High-Latitude
     rules (>= 48 deg: One-Seventh of Night, Middle of Night, Angle-Based).
   - Automatically selects the standard calculation method for your
     country (ISNA, MWL, Umm al-Qura, Diyanet, Egypt) with manual override.

3. Analog & 24-Hour Digital Clock + Qiblah Finder + Sun Projection
   - 4 iOS 27 Glass Light & Pearl layouts.
   - Auto-Luminary glow in dark or poor-light conditions.
   - Embedded Sun Projection arc (Fajr -> Shuruq -> Dhuhr -> Asr ->
     Maghrib -> Isha) directly on the clock face.
   - Qiblah Finder with live compass degrees, +/-5 deg lock & flash,
     and GPS displacement tracking.

4. Perpetual Calendar, Ramadan Countdown, Rafiki AI & Spiritual Habits
   - Perpetual Gregorian & Hijri calendar with regional +/-2 day offset.
   - Rafiki AI multilingual assistant in 7 languages (English, Dansk,
     Arabic, Turkish, Urdu, Swahili, Somali).
   - Colored Tajweed Quran reader & audio (via AlQuran Cloud), Daily
     Adhkar counter, Private Prayer & Qada tracker, and Random Islamic
     Quiz with topic explanations.

RP-117 QURAN ARABIC / TRANSLATION / AUDIO ISOLATION
- Added mobile and desktop browser coverage using deterministic AlQuran Cloud response fixtures.
- Verifies Arabic text and English translation remain separate DOM paragraphs.
- Verifies word-sync spans and amber playback highlighting remain inside Arabic text only.
- Starts mocked audio playback and confirms neither Arabic nor translation content is mutated or mixed.
- App version/cache: 2026.12.05-RP117 / ummahsalah-v117-20261205.
- Node and Chromium CI must pass before this restore point is considered verified.

RP-116 PRAYER ALERT IN-APP FALLBACK REGRESSION
- Added Node regression coverage proving the scheduled Fajr reminder still invokes the in-app alert toast when browser notifications are denied or unsupported.
- Keeps the browser notification API optional; no remote push or guaranteed closed-app delivery is claimed.
- Preserve all existing permission, Quran, audio, offline and auto-update regression coverage.
- App version/cache: 2026.12.05-RP116 / ummahsalah-v116-20261205.
- Node and Chromium CI must pass before this restore point is considered verified.

RP-115 NOTIFICATION DENIAL & UNSUPPORTED FALLBACK
- Added Chromium regression coverage for denied permission: explain browser settings and do not repeat the permission prompt.
- Added unsupported Notification API coverage: disable the browser-only control while retaining the in-app reminder explanation and alerts.
- Preserve existing permission, iOS Home Screen guidance, service-worker dispatch, Quran, offline and auto-update tests.
- App version/cache: 2026.12.05-RP115 / ummahsalah-v115-20261205.
- Node and Chromium CI must pass before this restore point is considered verified.

RP-114 BROWSER NOTIFICATION INTEGRATION
- Added Chromium end-to-end checks for permission default state and explicit user-click request behavior.
- Added iPhone/iPad browser user-agent coverage for Home Screen installation guidance.
- With permission granted, verifies a real service-worker notification can be displayed and enumerated.
- Preserves existing Quran bookmark/audio, offline app-shell, and multi-tab update browser regressions.
- App version/cache: 2026.12.05-RP114 / ummahsalah-v114-20261205.
- Node and Chromium CI must pass before this restore point is considered verified.

GLOBAL AUTO-UPDATE — LOCKED PROJECT REQUIREMENT

RP-111 WORLDWIDE MOSQUE DISCOVERY QUALITY
- Verified by GitHub Actions run 47425534909: all 45 Node tests passed; Chromium mobile/desktop, offline recovery and RP-110-to-RP-111 two-tab update tests passed. Complete source ZIP generated.
- Global discovery validates latitude/longitude bounds and IANA timezones using Intl.DateTimeFormat, including valid UTC/Etc zones.
- OSM results are Unicode-name normalized, conservatively deduplicated against each other and saved mosques, and ranked named-first then nearest to the searched place before the 40-result cap.
- Discovered congregation schedules remain unverified; never invent Iqamah or Jumu’ah times.

RP-110 PRAYER ALERT RESUME RELIABILITY
- Verified by GitHub Actions run 47423666632: all 42 Node tests passed; Chromium mobile/desktop, offline recovery and RP-109-to-RP-110 two-tab update tests passed. Complete source ZIP generated.
- The prayer ticker now runs an immediate recovery check when the app becomes visible, returns via pageshow, regains focus, or reconnects online.
- Resume checks use a bounded five-minute grace period; normal foreground ticks retain the one-minute window. Persisted delivery keys prevent duplicate reminders.

RP-109 PRAYER ALERT SCHEDULING
- Verified by GitHub Actions run 47415855978: all 39 Node tests passed; Chromium mobile/desktop, offline recovery and RP-108-to-RP-109 two-tab update tests passed. Complete source ZIP generated.
- The Alert Timing setting now drives mosque-local Adhan reminders at 0, 10 or 15 minutes before prayer; Iqamah mode uses the existing congregation-time alert path.
- Reminders are checked on the one-second foreground ticker, deduplicated across reloads with saved alert keys, respect each prayer toggle, and handle a tomorrow Fajr reminder that falls before local midnight.

RP-108 TIMEZONE & PRAYER-TIME RELIABILITY
- Verified by GitHub Actions run 47414597955: all 37 Node tests passed; Chromium mobile/desktop, offline recovery and RP-107-to-RP-108 two-tab update tests passed. Complete source ZIP generated.
- Bare GMT/UTC offsets are treated as zero instead of inheriting the device's local timezone; fractional offsets and northern/southern DST are regression-tested.
- Solar prayer calculation cache keys now include the IANA timezone, preventing reuse of a cached result under a different zone for the same date and coordinates.

RP-107 MULTI-TAB UPDATE SYNCHRONIZATION
- Verified by GitHub Actions run 47412578149: 34/34 Node tests and Chromium mobile, desktop, offline-recovery and two-tab handover tests passed.
- Tabs sharing the same browser profile serialize the version announcement with the Web Locks API where supported, so simultaneous service-worker handovers display one update dialog rather than duplicates.
- Every controlled tab reloads once when the new service worker takes control; the shared browser storage keeps Quran bookmarks and settings available across tabs.
- Slow network and CacheStorage writes are covered by regression tests; a successful network response remains available if cache persistence fails.

RP-106 OFFLINE UPDATE RELIABILITY
- A new worker must fully cache the required app shell (root, index.html, manifest.json, version.json) before it can activate. If a required file cannot be cached, installation fails and the previous active worker/cache remains available.
- Optional app icons may fail without blocking the update.
- Successful network app-shell responses are written to CacheStorage before the fetch handler resolves. If caching fails, the network response is still returned.
- Offline navigation falls back to the exact cached request or the last known-good index.html. Existing localStorage-backed app settings/bookmarks and separate Quran audio/user caches are preserved.
----------------------------------------------
- One canonical service-worker update manager serves installed PWAs, normal browser tabs, and saved bookmarks at the same HTTPS origin.
- The app checks for updates on launch, when returning to the foreground, after network reconnection, and every 15 minutes while visible.
- New service workers activate automatically; active clients reload once under the new controller.
- After the new version loads, a one-time accessible popup announces the exact version and offers a Continue button.
- Offline devices update when they reconnect and next launch or resume the app; no web app can remotely update a permanently offline or closed device.
- Preserve this update engine, version announcement, service-worker cache policy and regression tests in every future release. Do not add duplicate service-worker registration/update managers.

OFFICIAL PROJECT & RELEASE POLICY
---------------------------------
- The official app is hosted at https://gebbazz.github.io/Ummatisalah/.
- Repository changes must be proposed through a dedicated development branch and pull request.
- Only the project owner may approve merges, official releases, production deployments, hosting changes or secret changes.
- Keep API keys and private credentials in provider-side secret storage; never place them in browser code or repository files.
- Do not publish mosque schedules, Iqamah times or community events externally without explicit mosque-specific consent.
- Public source visibility does not authorize contributors to represent a fork or modified copy as the official application.

HOW TO INSTALL ON MOBILE
------------------------
- iOS (iPhone/iPad): Open your live https:// URL in Safari -> Share ->
  Add to Home Screen.
- Android: Open in Chrome -> Menu -> Install app, or build the native
  APK using ummahsalah_android_studio.zip in Android Studio.
========================================================================
