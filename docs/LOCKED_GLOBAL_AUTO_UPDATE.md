# LOCKED REQUIREMENT — Global UmmahSalah automatic updates

Status: Permanent project requirement, introduced in RP-105.
Applies to every future source ZIP, branch, release, and production deployment.

## Coverage
The same-origin UmmahSalah web app must update for:
- Installed Android and desktop PWAs.
- iOS/iPadOS Home Screen web apps where the browser supports service workers.
- Normal browser tabs and saved bookmarks that open the canonical HTTPS origin.
- Existing browser profiles with an app shell stored by the service worker.

A bookmark is a URL, not a separate app copy. Updates apply when it opens the same canonical origin. Different forks, mirrors, domains, native APKs, or separately packaged app builds are outside this web service-worker update channel unless explicitly integrated.

## Required behavior
1. Register exactly one canonical service worker with updateViaCache: 'none'.
2. Check on app launch, when the page becomes visible, on network reconnection, on persisted pageshow, and every 15 minutes while visible.
3. New service worker install calls skipWaiting; activation claims existing clients.
4. Each controlled page reloads at most once on controllerchange.
5. Persist the last version run by the browser profile.
6. After the new version loads, display one accessible version announcement dialog containing the exact version and a Continue button.
7. Do not repeat the same announcement on every subsequent launch.
8. When offline, retain the existing app shell and user data. On reconnect and next launch/resume, check and apply the latest published update.
9. Only delete prior UmmahSalah app-shell caches matching the established naming policy. Never delete unrelated origin caches, user data, Quran audio, or user-generated content.
10. Keep version.json, manifest.json, index.html, embedded/downloadable service worker, and sw.js version/cache identifiers aligned.
11. A new worker must successfully cache required core shell files before activation; failed required-shell installation must leave the previous active worker/cache available.
12. Optional icons may fail without blocking the update. Network shell responses must finish their cache write before fetch handling resolves, while cache-write failures must not block a valid network response.
13. Offline navigation must fall back to the last known-good cached index.html. Do not remove or rewrite localStorage-backed app settings/bookmarks or separate Quran audio/user caches during worker updates.

## Non-negotiable future-development lock
- Do not remove, weaken, fork, or duplicate the canonical update manager.
- Do not add a second service-worker registration or competing timer/update manager.
- Every release must bump the app version and app-shell cache key consistently.
- Every future RP branch and source ZIP must retain this file and all RP-105 update tests.
- Any update-engine change must include regression coverage for registration uniqueness, online/foreground checks, controller handover, one-time popup, version text, offline cache safety, and generated-worker parity.
- Prayer-time timezone offsets must treat bare GMT/UTC as zero independent of the device timezone; the solar calculation cache key must include the IANA timezone. Preserve regression coverage for fractional offsets and northern/southern DST transitions.
- Do not claim an offline or closed device is updated immediately. Such a device receives the update when it reconnects and next launches/resumes the app.
- Do not claim an update is globally deployed until the updated source is published to the canonical live hosting origin.

## Current implementation
- Version: 2026.12.04-RP108
- Cache: ummahsalah-v108-20261204
- Update manager: installAppUpdateManager() in index.html
- Popup: showAppUpdateAnnouncement()
- Tests: tests/service-worker-cache-policy.test.js and tests/browser/quran-bookmarks.playwright.cjs
- Service worker: sw.js
- Generated/downloadable worker: String.raw embedded worker source in index.html; exact parity is regression-tested
