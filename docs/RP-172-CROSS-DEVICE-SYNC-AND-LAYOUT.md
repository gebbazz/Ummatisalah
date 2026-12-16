# RP-172 — Cross-device release consistency and responsive layout

Status: implementation proposal on isolated branch; not deployed.
Branch: rp-172-cross-device-sync-and-layout-fix
Parent: rp-170-mosque-admin-verification-design

## Owner decisions
- Defer Iftar and Taraweeh features entirely for the current phase. No implementation, marketing claims, or notifications. Revisit only after explicit owner approval.
- Prioritise verified local mosque identity and timetable synchronization across supported clients.
- Fix overlapping/overflowing controls in the alerts interface.
- Do not merge or deploy without explicit approval.

## Repository inspection — 2026-12-16
- Default branch is `main`.
- `.github/workflows/static.yml` deploys GitHub Pages on pushes to `main` or manual workflow dispatch. It does not deploy feature branches or pull requests.
- The `main` branch `index.html` advertises app version `2026.12.09-RP149`; `version.json` and `manifest.json` also report RP149; `sw.js` uses cache `ummahsalah-v149-20261209`.
- The RP-170 design branch contains app version RP162 and cache `ummahsalah-v162-20261213`, but that branch is not the Pages deployment source. Therefore RP162 work on that branch cannot appear at the public GitHub Pages URL until changes are integrated into `main` and the Pages workflow completes.
- The supplied GitHub Pages screenshot says the last deployment was last week, consistent with a stale public deployment.
- The iPhone screenshot alone cannot prove which exact deployed build or cached service-worker controller it was showing. Inspect the app's displayed version and `version.json` on the device after a future approved deployment.
- The existing update manager registers `sw.js`, calls `registration.update()` on visibility/online/pageshow and every 15 minutes. The service worker is network-first for app-shell requests and falls back to cache offline. The mechanism still depends on the new `index.html` and `sw.js` being deployed to the Pages source branch.

## RP-172 code changes
- Bumped the branch build identifiers to RP172 in `index.html`, `manifest.json`, `version.json` and service-worker cache key.
- Hardened the Notifications view's 5/7-column grid and first/second cards with min-width/full-width constraints.
- Made the Prayer & Adhan Alerts header wrap on narrow widths.
- Made each prayer toggle row wrap and prevent its action button from shrinking; long labels may wrap.
- Made the custom reminder date/button row responsive.
- No prayer calculation, mosque data, push backend, production settings or credentials changed.
- These changes are source edits on this branch only; visual browser testing remains required before merge.

## Priority plan — verified mosque timetable synchronization
1. Establish a single canonical mosque identity per record: provider ID(s), name aliases, full address, coordinates and IANA timezone. Do not select a same-name mosque based on name alone.
2. Define timetable provenance classes: mosque-authorised official timetable, provider-sourced timetable with known provenance, and calculated estimate. Do not label a provider directory record as locally verified.
3. Preserve the current Masjid Al-Iman 2026 timetable as the baseline for that exact mosque until the mosque's identity and replacement timetable are confirmed. Do not replace it with Masjidi values merely because the directory name matches.
4. Build a per-mosque source precedence and freshness record: source, last verified, effective date range, timezone, calculation convention/adjustments, Adhan values and separately available Iqamah values.
5. Compare provider daily/monthly/yearly outputs against mosque-approved timetable samples before enabling sync for a mosque. Flag missing, stale or conflicting values instead of silently falling back.
6. Add an authorised mosque-admin workflow for submit/update/renew/revoke timetable data; require verification evidence and audit history. Automated validation can detect malformed data but cannot itself prove mosque authority.
7. Use one canonical verified timetable service for UI, calendar exports and push scheduling so all clients consume the same record/version.
8. Test iPhone PWA, Android PWA and desktop Chrome/Safari/Firefox/Edge after Pages deployment; compare selected mosque ID, timezone, timetable revision and displayed version.
9. Add a deployment release gate: main commit -> Pages Actions success -> public `version.json` matches intended version -> public `sw.js` cache key matches -> browser/PWA smoke tests. A merged PR alone is not proof of deployment.

## Browser / installed bookmark update procedure after approval
- Verify the public `version.json` first; it must match the release build.
- Open the public app in a normal browser tab with network access and perform a hard refresh if it still shows the prior version.
- If a browser profile retains an old service worker, use browser site settings to clear this site's cached data/service worker, then reopen the canonical URL. This should be a troubleshooting step after confirming deployment, not the normal update mechanism.
- Installed iOS/Android PWAs should be opened online and allowed to receive the new service worker; confirm the in-app version. Do not ask users to reinstall by default.
- A home-screen bookmark is a launch shortcut, not an independent deployment. It cannot update until the website release is live.

## Iftar / Taraweeh
Deferred. Do not implement or publish fasting/communal Iftar times or Taraweeh event features in this phase. Keep RP171's religious safety policy as a future guardrail only.

## Scope protection
No merge, deployment, production Worker/D1 changes, secrets, timetable replacement, push scheduling change, or live mosque-data migration authorised by this document.
