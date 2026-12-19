# RP-214 — cross-platform acceptance preparation (local, not executed on devices)

## Evidence and release gates
- Published PR #67 draft head f34b0a90e7973ea861f1d710ce5f763e3c2ba2d7: Run 386 (50550678922), 5/6 successful jobs. Node suite 336/337; RP-111 Web Locks assertion failed because multiline callback did not match one-line regex. Backend focused tests, Worker type/bundle, local D1 and isolated schema acceptance passed before that failure.
- Chromium browser regression: Quran bookmarks, schedule source/cache, responsive notification layout, overflow, PWA install/offline, persisted profile restart, version handover, multi-profile update isolation, push opt-in/opt-out all passed. Chromium desktop, WebKit desktop/mobile, Firefox desktop reference jobs passed.
- Local candidate uses whitespace-tolerant assertion; 54/54 targeted and 337/337 full Node passed. No browser-runtime differences relative to published head. Local browser launch blocked by missing executable; CI for new candidate not run.
- Gate: explicitly approved conditional draft-branch publication and green matching-head CI first. No private staging activation, real push or device testing authorized here.

## Owner-guided matrix (all physical-device rows NOT RUN)
| Platform | Modes | Required checks | Evidence |
| --- | --- | --- | --- |
| iOS/iPadOS | Safari + installed home-screen PWA | Install/launch, update handover, two tabs, offline/restart, consent & permission, denial/opt-out, layout at portrait/landscape | OS/build, app version, test identifiers, redacted screenshots, observed result |
| Android | Chrome + installed PWA | Same; also system notification settings/app restart | Same |
| Windows | Chrome, Edge, Firefox | Multi-tab update, independent profiles, reload/offline, layout and permission changes | Same |
| macOS | Safari, Chrome, Firefox | Same; installed web app where supported | Same |

## Synthetic test sequence (private isolated staging only after separate approval)
1. Preflight: owner confirms distinct staging origin and staging bindings, no production secrets/routes, synthetic account and timetable, exact tested build, fail-closed access; preserve official Al-Iman timetable.
2. Snapshot consent, permission, health states and local version without saving endpoints/subscriptions/credentials. Start two simultaneous tabs on old version, update once; exactly one global announcement per profile/version, separate profiles independently announce, bookmarks and preferences isolated. Refresh and offline/restart must preserve app state.
3. Exercise consent disabled, permission default/denied/granted and explicit user gesture; verify no permission prompt on load or opt-out, no duplicate reminders, opt-out persists and recovery is bounded. Use synthetic fixtures for subscription rotation, stale/changed acknowledgement, rejected registration, changed settings and offline recovery. No production calls.
4. Verify queue/schedule-acceptance labels never imply actual delivery. If owner later separately authorizes real test delivery, use isolated staging only and a designated test device; record redacted OS notification evidence, timestamp/timezone, expected vs observed status, duplicate count, opt-out result. No device delivery claim before observation.
5. Check responsive notification banner, controls, wrapping and accessibility (focus, keyboard, zoom, contrast and readable labels). Check Quran reciter/Surah selection, Saad al-Ghamdi and Yasir al-Dawsari, player/mini-player, verse highlights/bookmarks, Tajweed legend, scrolling, translation download, offline storage, prayer timetable source and version alignment.
6. Record PASS/FAIL/BLOCKED/NOT RUN, platform/OS/browser, install mode, candidate commit, synthetic case, expected and actual result, redacted evidence and owner sign-off. Stop on leakage, unverified timetable, unexpected push or consent violation.

No physical rows have been executed; actual device delivery, private staging authorization/runtime and provider integration remain unverified.
