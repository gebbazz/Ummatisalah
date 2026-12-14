# RP-168K — Mobile horizontal-overflow diagnostic

- Base source: complete RP-168J candidate `0f6bb2ebe8bf30f9459038215ef420abed2d0d1f`.
- Purpose: identify the actual DOM element(s) responsible for any page-level horizontal overflow, especially the earlier reported 471px document width at a 390px viewport.
- This diagnostic does not apply blanket overflow clipping and does not change layout, application logic, version metadata, service worker, Worker, D1 or credentials.
- Browser widths: 1440, 1024, 768, 430, 414, 390, 375, 360 and 320 CSS pixels.
- It records document/body scroll widths, visible out-of-viewport elements, each candidate's dimensions and clipping-ancestor chain, plus screenshots.
- The workflow uploads `rp168k-artifacts` even when the diagnostic step fails.
- Root cause and corrective CSS must be selected only after inspecting the captured evidence.
- Draft only; no merge or production deployment.
