# UmmahSalah — Deployment and installation guide

## 1. What this repository currently delivers

UmmahSalah is a web application/PWA. The repository's current service worker requires the following root files to be deployed together:

- `index.html`
- `sw.js`
- `manifest.json`
- `version.json`
- `icon-512.jpg`

**Recommended deployment rule:** publish the complete repository web root, preserving its directory structure. Do not upload only the four files listed in older instructions; `version.json` is part of the required service-worker app shell. Keep `index.html`, the embedded downloadable worker source, `sw.js`, `manifest.json` and `version.json` synchronized to the same release.

Do not rename root files or place them in a subfolder unless the manifest scope, service-worker registration, cache URLs and app links are updated and tested together.

## 2. Hosting requirements

- Use HTTPS for any public deployment. Service workers and reliable PWA installation require a secure context; localhost is only a development exception.
- Serve `index.html` as HTML, `sw.js` as JavaScript, `manifest.json` and `version.json` as JSON, and `icon-512.jpg` as an image.
- Ensure the host does not block or rewrite `sw.js`, `manifest.json` or `version.json`.
- Ensure the service worker is served from the intended app root so its scope covers the application.
- Do not cache `sw.js` aggressively at the CDN/host layer. The app registers it with `updateViaCache: 'none'`; hosting configuration must not override this with stale immutable caching.
- Verify that the deployed version URL and cache identifier match the release snapshot before announcing an update.
- Deploy to a staging URL first and complete the release checklist in `docs/RP-131-RELEASE-READINESS.md`.

Hosting providers such as Netlify, GitHub Pages, Cloudflare Pages or a conventional HTTPS web host may be used, provided they satisfy the requirements above. Provider-specific settings must be verified in the target account; this repository does not confirm that any hosting account is configured.

## 3. Android installation

1. Open the HTTPS staging or production URL in current Chrome on Android.
2. Use Chrome's install option when it is offered.
3. Launch UmmahSalah from the Home Screen/app drawer.
4. Verify the app name, icon, standalone display, Quran audio, bookmarks and offline behavior.
5. Record the device model, Android version, Chrome version, deployed build identifier and test evidence.

A desktop Chromium test is not a substitute for this physical-device check.

## 4. iPhone and iPad installation

1. Open the HTTPS staging or production URL in Safari on the device.
2. Use Share → Add to Home Screen.
3. Launch UmmahSalah from its Home Screen icon.
4. Verify the app name, icon, standalone display, Quran audio, bookmarks and offline behavior.
5. Record the device model, iOS/iPadOS version, Safari version, deployed build identifier and test evidence.

A simulated iPhone user-agent in desktop Chromium is not a substitute for this physical-device check.

## 5. Notifications — important current limitation

The current app labels its browser reminders as local reminders while UmmahSalah is open, not remote push alerts. Browser notification permission is requested only after the user explicitly chooses Enable Browser Alerts. The app can dispatch a browser notification through the service worker while its running code handles a prayer alert.

**Do not advertise reliable closed-app/background prayer notifications or remote push delivery as an existing capability.** This repository does not establish a deployed push server, subscription storage, push delivery worker, VAPID configuration or end-to-end background delivery. Those require a separate implementation and physical-device verification.

Keep the in-app reminder fallback available where browser notifications are unavailable or denied.

## 6. Native app packaging

The current repository and automated tests establish a web/PWA workflow. They do not by themselves prove that a signed iOS `.ipa`, App Store submission, Android `.apk` or Play Store `.aab` is ready.

Native packaging requires a separately configured Capacitor/native project, platform SDKs, signing credentials, privacy declarations, notification entitlement/configuration where applicable, and device testing. Do not infer that a companion Android Studio ZIP or an Xcode project exists unless it is present in the release artifact and has been inspected.

## 7. Release control

- Keep development pull requests separate and unmerged until the project owner approves the release plan.
- Build a release candidate from one reviewed commit, not a mixture of branch snapshots.
- Preserve the complete RP source ZIP and its checksum.
- Deploy to staging first; capture the deployed commit, URL, timestamp and version.
- Complete all automated checks and physical-device checks before production.
- Production deployment, PR merges and public release require explicit owner approval.
