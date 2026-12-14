# RP-168J — Complete-source reconciliation and notification layout regression

- Repository: https://github.com/gebbazz/Ummatisalah
- Base: PR #60 head `4f042eee4b5f7d5ec5f3a3f9e07c18bbfd36d4b1` (the complete stacked RP-162 source tree).
- The RP-168I restore archive was incomplete: it contained 219 files while the canonical RP-162 Git tree contains 265 tracked blobs. The earlier 126-pass/15-fail archive test run is therefore not a valid complete-repository regression result.
- Canonical files confirmed in the Git tree include `version.json`, `icon-512.jpg`, and the Supabase migration files.
- This candidate starts from the complete RP-162 branch, not the incomplete RP-168I archive.
- `index.html`: remove the extra closing `</div>` after the Background Prayer Push panel; add `min-w-0` to both notification grid cards.
- Add a Node source regression test and a Playwright viewport acceptance script; add the browser script to the existing GitHub Actions workflow.
- No app version, manifest version, service-worker cache key, Worker, D1, credentials, or production branch is changed.
- This is a draft validation candidate. Do not merge or deploy without owner approval.
- Browser and full-suite results must be taken from GitHub Actions on this candidate, not inferred from local structural checks.
