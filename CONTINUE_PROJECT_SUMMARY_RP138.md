# UmmahSalah — continuation summary RP-138

Date: 2026-12-07
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-138-free-backend-comparison-cloudflare-prototype
Base: rp-137-subscription-idempotency-queue-safety
PR: pending CI; intended draft PR #48.
PR #47 RP-137 remains draft/open/unmerged. Earlier PRs remain draft/unmerged. No deployment.

## Owner preferences
- GitHub Pages must remain the permanent frontend host.
- Avoid monthly paid subscriptions and billing activation for now.
- Investigate alternative backend before relying on Supabase Free.

## Investigation conclusion
Cloudflare Workers Free + D1 is the best candidate so far: no seven-day inactivity pause documented; Workers Free has 100k requests/day, 10ms CPU/invocation and five Cron triggers/account; D1 Free has 5M rows read/day, 100k rows written/day, 5GB account total and 500MB per database. Cron supports every minute and uses UTC.
Important: conservative prototype dispatches one job/minute, theoretical max 1,440/day before missed runs/retries. This is beta scale only, not global scale. Quotas can cause query failures; no exact-time push guarantee.
Supabase Free pauses after low database activity across seven days. GitHub Actions schedule may be delayed/dropped. Firebase Functions requires Blaze billing plan.

## RP-138 changes
- Added Cloudflare Worker API endpoints matching the current app client.
- Added D1 subscription and prayer job schema.
- Added WebCrypto-based Web Push sender package @block65/webcrypto-web-push 2.0.0.
- Added minute Cron dispatcher, one-at-a-time claims, retries, stale lock recovery and invalid endpoint cleanup.
- Added VAPID key generation script and secrets/setup guide.
- Added exact origin checks, token hashing, HTTPS endpoint allowlist, bounded payloads, schedule validation.
- Frontend backend base URL now accepts Cloudflare Workers or Supabase Functions, with Cloudflare placeholder as default; still disabled until owner setup.
- Repaired malformed RP-137 Supabase SQL function migration and added regression guard.
- Added CI Node checks and Wrangler/TypeScript dry-run bundle.

## Not deployed
No Cloudflare account/project, D1 database, Worker, Cron Trigger, secrets, Supabase project, real VAPID credentials or real push delivery. GitHub Pages unchanged. No paid plan activated.

## Next
1. Inspect RP-138 CI and fix actual failures without weakening checks.
2. Package and integrity-check full RP-138 source ZIP.
3. If CI passes, present Cloudflare Free as the best beta candidate and provide simple owner setup steps; do not deploy without explicit approval.
4. Later test real push on physical Android and iOS Home Screen PWA.
5. Monitor free quotas and queue backlog; if scale exceeds free capacity, pause rollout and request owner decision before any paid option.

## Permanent requirements
Preserve Quran reading/scrolling, Tajweed, translation separation, verse/chapter bookmarks and highlights, both protected reciters, floating audio player, prayer calculations, mosque discovery, local alerts, optional background push, offline operation and PWA auto-update. Keep GitHub Pages. No paid subscription, merge or deployment without owner approval. After every milestone, create full source ZIP, summary, master continuation and chronological prompts.
