# RP-128 — Persistent browser-profile restart acceptance

## Automated scope
A real Chromium persistent profile is opened, used to create chapter and verse bookmarks through the Quran UI, fully closed, and reopened in a second browser process using the same profile directory. The second process starts offline and must recover the cached app shell and the browser-owned bookmark data. The test reconnects and confirms the bookmarks remain.

This is a desktop Chromium persistent-profile simulation. It is not proof of Android/iOS Home Screen installation or physical-device behavior.

## Automated assertions
- [ ] Legacy chapter bookmark remains.
- [ ] Verse bookmark remains.
- [ ] New chapter bookmark remains.
- [ ] Service worker cached app shell opens after full browser process restart while offline.
- [ ] Bookmark records remain after reconnection.
- [ ] No uncaught page errors during offline restoration.

## Physical device results — pending
| Device | OS/browser | Installed app | Force-close/reopen | Offline relaunch | Bookmarks | Audio | Update | Evidence |
|---|---|---|---|---|---|---|---|---|
| Android | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Not run |
| iPhone/iPad | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Not run |

Do not mark physical device testing passed based on desktop Chromium.
