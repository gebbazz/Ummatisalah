# RP-129 — Persistent profile update handover acceptance

## Automated simulation
- [ ] Start with RP-125 in a persistent Chromium profile and preserve three Quran bookmarks (two chapters, one verse).
- [ ] Close Chromium and reopen the same profile.
- [ ] Publish a simulated RP-129 release to the local test server.
- [ ] Trigger service-worker registration update.
- [ ] Verify RP-129 version announcement appears.
- [ ] Verify new service-worker app-shell cache is active and old app-shell cache is retired only after successful activation.
- [ ] Verify all Quran bookmarks remain unchanged.
- [ ] Close and reopen the profile offline; verify RP-129 shell and bookmarks remain.

This is an automated desktop Chromium profile simulation, not physical Android/iOS install evidence.

## Physical-device update checks — pending
| Device | OS/browser | Installed version | New version received | Announcement | Bookmarks preserved | Offline relaunch | Evidence |
|---|---|---|---|---|---|---|---|
| Android | Pending | Pending | Pending | Pending | Pending | Pending | Not run |
| iPhone/iPad | Pending | Pending | Pending | Pending | Pending | Pending | Not run |
