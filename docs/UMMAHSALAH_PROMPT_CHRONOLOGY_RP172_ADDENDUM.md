# RP-172 chronology addendum — 2026-12-16

- Owner decided to defer Iftar and Taraweeh entirely in current phase due religious accuracy concerns.
- New priority: verified local mosque timetable identity, source verification and synchronization across browser/PWA/devices.
- Owner reported alert/notification settings graphics still overlap in Chrome. Screenshot shows prayer toggle labels/buttons and reminder controls crowding/overlapping.
- Owner reports iPhone appears updated while public browser and installed bookmarks appear stale.
- Repository inspection: GitHub Pages workflow deploys only on pushes to main or manual dispatch. Default main app metadata is RP149; RP170 branch has RP162 and is not deployed. Public Pages screenshot reports last deployment last week. This is the confirmed deployment-source explanation; exact iPhone build remains unverified.
- Created branch rp-172-cross-device-sync-and-layout-fix based on rp-170.
- Updated index.html alert layout wrapping/min-width safeguards and bumped build identifiers to RP172 in index.html, manifest.json, version.json, sw.js.
- No merge, deployment, production backend/data changes performed. Responsive visual QA still required.
