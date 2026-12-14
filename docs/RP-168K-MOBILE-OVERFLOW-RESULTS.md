# RP-168K — Mobile horizontal-overflow diagnostic results

## Scope
- Source: complete RP-168J source branch.
- Diagnostic candidate: RP-168K PR #62.
- CI run #326: https://github.com/gebbazz/Ummatisalah/actions/runs/49394618939
- Diagnostic evidence artifact: `RP-168K-Mobile-Overflow-Diagnostic` (artifact ID `16809717842`).
- Browser job and backend job both completed successfully.

## Measured results

| Viewport | Document scroll width | Body scroll width | Root overflow |
|---:|---:|---:|---:|
| 1440px | 1440px | 1440px | 0px |
| 1024px | 1024px | 1024px | 0px |
| 768px | 768px | 768px | 0px |
| 430px | 430px | 430px | 0px |
| 414px | 414px | 414px | 0px |
| 390px | 390px | 390px | 0px |
| 375px | 375px | 375px | 0px |
| 360px | 360px | 360px | 0px |
| 320px | 320px | 320px | 0px |

- No visible out-of-bounds element without a clipping/scrolling ancestor was identified at any tested viewport.
- No browser page errors were recorded.
- At mobile widths, the measured out-of-bounds descendants were contained by intentional horizontal scrolling: the main navigation uses `overflow-x:auto`, and the seven-day timetable uses an `overflow-x-auto` wrapper. These did not increase document or body scroll width.
- The 390px screenshot shows the rendered application fitting the viewport without a horizontal document scrollbar.

## Interpretation
The earlier RP-168I report of 471px document width at a 390px viewport is **not reproducible** against the complete RP-168J source in this browser run. The measured root overflow is zero at all nine tested widths.

This does not prove what caused the earlier measurement: the RP-168I archive was incomplete and the exact earlier browser/setup state is not available for a direct replay. No speculative CSS change has been made.

## Regression hardening
The diagnostic script now fails the browser job if `document.documentElement.scrollWidth` exceeds `clientWidth` by more than 1px at any tested viewport. Evidence upload remains configured with `if: always()`.

## Next
- Keep PR #62 draft and unmerged.
- If the owner still observes horizontal scrolling on a physical device, capture device/browser, viewport and a screenshot/video to reproduce that specific environment.
- Continue other release-readiness checks without hiding horizontal overflow globally.
- No production deployment, merge, app version/cache-key change, Worker/D1 change or credential change.
