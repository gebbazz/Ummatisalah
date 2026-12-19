# RP-187 — Cross-device acceptance and release gate
Date: 16 December 2026. Baseline: RP-186 commit a912e960db1b4f87ec438b5ffeb97d822b545d73. PR #67 remains draft, open, unmerged. Baseline CI run 49896831004 passed both jobs, including Node regressions/local Worker-D1 integration, Playwright Chromium schedule/cache, notification layout, offline app-shell, persistent profile update/restart, multi-profile isolation and simulated push opt-in/out. That evidence is not a physical device, real push or real RP-182–186 integration result.

## 1. Automated extension
Existing Chromium mobile-sized browser tests default unchanged in profile (390x844), now using a profile helper. RP-187 adds independent, bounded CI matrix jobs with pinned Playwright 1.56.1:
- Chromium desktop 1440x900
- Firefox desktop 1440x900
- WebKit mobile-sized 390x844
- WebKit desktop 1440x900

Each runs real browser-engine fixtures of the existing schedule/cache acceptance and service worker/offline app-shell/reconnect smoke on loopback. The schedule fixture blocks external requests and uses synthetic browser storage, not real provider data. The PWA fixture blocks third-party requests, verifies active worker, same-origin scope, manifest and icon, cached app-shell navigation and online return. It does not demonstrate native OS installation, full offline Tailwind/fonts/media, notification permission/delivery or all layouts. Test runner now bounds worker registration waiting and uses IPv4 loopback. Browser profile unit tests reject unknown engines instead of silently running Chromium; three local unit tests and syntax checks passed. Local browser executables are unavailable, so new matrix execution requires GitHub CI. Matrix failures must be investigated, not hidden or reclassified as passes. Keep existing Chromium push, layout, bookmarks and update tests. No runtime file changes.

## 2. Real device/browser matrix — ALL MANUAL CASES NOT RUN
Run on an isolated approved staging deployment with separate Worker/D1/VAPID and consenting test installation only, never production or real mosque user records. Record device/model (non-identifying), OS/browser version, browser vs installed PWA, viewport, UTC date/time, local timezone, exact source commit and displayed app/worker/cache versions. A WebKit Linux mobile-sized fixture is NOT iOS Safari or an iPhone Home Screen app; Firefox/Chromium Linux are not all desktop browsers, and Chromium mobile-sized is not Android. Do not claim physical-device coverage based on CI.

| Client | Browser launch | Installed app | Real OS push permission/delivery | Status |
|---|---|---|---|---|
| iPhone (owner-reported iOS device) | Safari | Home Screen PWA | With consent on staging | NOT RUN |
| Android | Chrome | Installed PWA | With consent on staging | NOT RUN |
| macOS | Safari, Chrome, Firefox | Where supported | With consent on staging | NOT RUN |
| Windows | Edge, Chrome, Firefox | Where supported | With consent on staging | NOT RUN |

## 3. Manual acceptance checklist (no real release approved)
Every row must have a timestamped pass/fail/not-run and sanitized evidence. Do not save installation tokens, credentials, identifying notification endpoints, or private evidence. Do not clear current production user data. Test on disposable staging profiles and use test notifications only.

| ID | Check | Pass criterion | Current status |
|---|---|---|---|
| C01 | Candidate version and worker | Commit, app version, version.json, manifest and active cache key correspond to the intended documented release. Candidate currently identifies RP172; do not mistake a later restore point for a deployed app version. | NOT RUN |
| C02 | Normal refresh/update | Approved staging build A to B updates without reinstall; visible update notice and displayed build ID; old worker hands off safely. Test app reopened, foreground, background/online recovery; bookmarks/settings survive. | NOT RUN |
| C03 | Official Al-Iman | Select exact app-local al-iman-cphs; 13 Dec 2026 Fajr 06:10, Iqamah 06:20; compare rest of day against embedded official timetable. No provider mapping guess. | NOT RUN |
| C04 | Unverified cache | Untrusted cached source cannot supply Adhan/Iqamah regardless of claimed verification online/offline; correct fallback label; no stale provider takeover. | NOT RUN |
| C05 | Offline and reconnect | Previously loaded app shell opens, official embedded times and bookmarks available; network-dependent content labelled; no false claim that remote audio/new translation is cached; reconnect updates normally. | NOT RUN |
| C06 | Layout | Portrait/landscape, 320px narrow viewport and larger displays; notification controls and Rafiki do not overlap, long text wraps, controls remain reachable without unintended page overflow. | NOT RUN |
| C07 | Quran baseline | Locked reciters Saad al-Ghamdi/Yasir al-Dawsari visible; floating controls, bookmarks/highlights/mini-player, Tajweed legend, reader/scroll, translation and offline storage tested without claiming missing features passed. Check chapter transitions and audio/playback on mobile. | NOT RUN |
| C08 | Mosque search | Search Denmark, London and Italy; correct city/country result, no static Denmark label, same-name mosques not automatically mapped. | NOT RUN |
| C09 | Push opt-in/out | Staging permission granted/denied and revoked, queued count visible, background/banner text readable (especially iPhone), test alert received once and click opens correct app scope; opt-out removes jobs/subscription. No production messages. | NOT RUN |
| C10 | Unified source | Only after secure integration: same canonical ID, timezone, date and exact release/revision in UI, countdown, download and queued/dispatch job. Missing Iqamah not invented. Unpublished/revoked/conflicting data cannot activate. | BLOCKED — integration unfinished |
| C11 | Time and revision edge cases | Winter/summer, DST gap/fold, overnight/high-latitude and Friday/multiple congregations resolved with reviewed source; newer draft cannot displace released revision; cancel obsolete jobs after revision/revocation. | BLOCKED — integration unfinished |
| C12 | Access control/consent | Real authenticated identity and evidence, reviewer authorization, tenant isolation, independent review, consent/retention/revocation and explicit owner publication approval. No browser claims trusted. | BLOCKED — integration unfinished |
| C13 | Recovery/rollback | Staging rollback restores prior accepted release and cache; no stale push, no settings loss; later approved production release has independent rollback plan. | NOT RUN |

## 4. Release blockers and next steps
- RP-182–186 are isolated reference prototypes; real identity and evidence, reviewer/independent listing workflow, timezone modeling, source release workflow, authoritative runtime adapter, D1 security/transactions, offline authenticity, exports and server-side push integration remain incomplete. Even entirely green browser CI is not authority for merge/deploy or provider sync. Do not call these operational.
- Masjidi dedicated key, exact Masjid Al-Iman identity and actual reviewed payload still unconfirmed in project context. Retain owner-supplied embedded Al-Iman and no live provider activation. Iftar and Taraweeh deferred.
- RP-188: inspect existing staging status read-only and plan runtime adapter/integration work against separately approved free staging. Obtain explicit owner decisions before provisioning new accounts/services, staging schema or credentials, real identity/evidence collection, deployment, merge or production change. Reuse existing authorized infrastructure where verified, do not assume staging already exists.
- Proceed only after successful matching-head CI, physical-client acceptance with real evidence, unresolved blockers closed and explicit owner approval. A release candidate cannot be validated by changing its version string alone. No merge, Pages workflow invocation, Worker deployment, secret changes, D1 mutation or live timetable changes in RP-187.
