# RP-130 — Multi-profile isolation and update acceptance

## Automated simulation
- [ ] Create two independent persistent Chromium profiles with distinct chapter/verse bookmarks.
- [ ] Update both from RP-125 to RP-130.
- [ ] Verify each profile receives its own update announcement and new service-worker cache.
- [ ] Verify each profile retains only its own bookmark records.
- [ ] Close/reopen both profiles offline and verify RP-130 app shell and data remain separate.

This is desktop Chromium profile-isolation evidence, not physical Android/iOS device testing.

## Physical device checks — pending
| Device/profile | Installed version | Update announcement | Bookmarks preserved | Offline restart | Evidence |
|---|---|---|---|---|---|
| Android user profile | Pending | Pending | Pending | Pending | Not run |
| iOS/iPadOS Home Screen | Pending | Pending | Pending | Pending | Not run |
