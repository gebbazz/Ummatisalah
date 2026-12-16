# RP-171 chronology addendum — 2026-12-16

- Owner shared Masjidi's WhatsApp response to the clarification email.
- Provider says Iftar and Taraweeh are captured through Events; specific examples can be supplied; downloadable prayer times include Salah and Iqamah if available; global mosque database exists but Iqamah coverage is limited.
- Owner raised concern that inaccurate UmmahSalah sunset/Maghrib times could lead users to break fast too early or late.
- Decision: no global accuracy claim; distinguish astronomical sunset, mosque Maghrib/Adhan, communal Iftar event time and Taraweeh. No authoritative Iftar push from stale/conflicted/unknown data. Initial launch should not send authoritative fasting-end alerts from calculated estimates. Estimated values, if ever offered, require opt-in, explicit estimate label and religious/product review.
- Created branch rp-171-fasting-time-safety-policy and policy document. Documentation only; no application or production changes.
- Next: request redacted event payloads and matching calendar/PDF/JSON examples; verify provenance, timezone, recurrence, freshness and missing-Iqamah semantics; then assess implementation gates.
