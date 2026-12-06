# RP-127 — PWA installability and physical-device acceptance

## Automated CI scope
RP-127 adds a Chromium browser smoke test for:
- Active service-worker registration on localhost (a secure context for browser development).
- Standalone manifest display mode and start URL remaining inside manifest scope.
- PWA icon HTTP reachability and image MIME type.
- Versioned app-shell cache creation.
- Offline navigation falling back to the cached app shell.
- Recovery after returning online.

These are desktop Chromium simulations at a mobile-sized viewport. They are not equivalent to installing on a physical Android or iOS device.

## Physical-device acceptance — NOT YET EXECUTED
Record the device model, OS version, browser version, deployment URL, date, and tester for every run. Do not mark a row passed without a real-device result.

### Android Chrome
- [ ] Open the HTTPS production/staging URL in Chrome.
- [ ] Confirm the browser offers the supported install action (menu or install prompt).
- [ ] Install UmmahSalah and launch it from the Home Screen/app drawer.
- [ ] Confirm standalone display and correct app icon/name.
- [ ] Sign in is not required for Quran bookmarks; create a chapter bookmark and a verse bookmark.
- [ ] Close and relaunch the installed app; verify both bookmarks remain.
- [ ] Play Saad al-Ghamdi and Yasir al-Dawsari; test pause/resume/stop and chapter transitions.
- [ ] Load the app online once, enable airplane mode, fully close and relaunch; verify the cached app shell and previously cached Quran data behave as documented.
- [ ] Restore connectivity; verify the app recovers and checks for an update.
- [ ] Publish a test version to staging only; verify the update announcement and new controller behavior without losing bookmarks.
- [ ] Test prayer alerts with foreground/background app states and document OS battery restrictions.

### iPhone / iPad Safari
- [ ] Open the HTTPS production/staging URL in Safari.
- [ ] Use Share → Add to Home Screen; launch the saved icon.
- [ ] Confirm standalone display and correct app icon/name.
- [ ] Create chapter and verse bookmarks; close and relaunch; verify persistence.
- [ ] Test both reciters and all player controls.
- [ ] Load the app online, enable airplane mode, fully close and relaunch; record which Quran content is actually available offline.
- [ ] Restore connectivity; verify app recovery and update announcement.
- [ ] Test prayer reminder behavior with the app foregrounded and backgrounded.
- [ ] Document iOS version and notification permission state; do not assume Android notification behavior applies to iOS.

## Release blockers
- Physical-device installation and update checks are outstanding.
- Closed-app/background prayer notifications must not be promised unless the deployed push-notification infrastructure and device tests prove them.
- No production URL, hosting setup, push server, or real-device evidence is supplied by this CI checklist.
- Keep PRs draft/unmerged and do not deploy without explicit approval.

## Results
| Device / OS | Browser | Install | Offline relaunch | Update | Audio | Prayer alerts | Evidence |
|---|---|---|---|---|---|---|---|
| Android | Pending | Pending | Pending | Pending | Pending | Pending | Not run |
| iPhone/iPad | Pending | Pending | Pending | Pending | Pending | Pending | Not run |
