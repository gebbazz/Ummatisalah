# RP-171 — Fasting-time accuracy and Iftar publication safety policy

Status: DESIGN / SAFETY POLICY ONLY — not implemented.
Branch: `rp-171-fasting-time-safety-policy`
Parent: `rp-170-mosque-admin-verification-design`

## 1. Decision

UmmahSalah must not present an unverified or stale time as an authoritative time to end a fast. No global claim of 100% synchronization or universal local authority coverage may be made. If source identity, location, timezone, date, method, freshness or local convention is uncertain, the app must disclose that uncertainty and must not issue an authoritative Iftar notification from that data.

## 2. Masjidi response captured by the owner

The provider's WhatsApp reply states:
- Iftar and Taraweeh are captured using the Events feature.
- The provider can supply specific examples.
- Downloadable prayer times contain both Salah and Iqamah where available.
- The provider has a global mosque database but limited Iqamah coverage.

Interpretation:
- Global directory coverage does not establish that each mosque's timetable is locally verified or current.
- "Where available" means missing Iqamah must remain explicitly missing; never infer or manufacture it.
- Event records must be inspected to determine whether Iftar/Taraweeh are structured, date-specific, timezone-aware and suitable for safe display. Do not assume event content is a canonical fasting-time source.
- Masjidi documentation describes Salah/Adhan as calculated using masjid location/settings and Iqamah as mosque-maintained. Actual payloads, provenance fields, update freshness and exact semantics still require captured examples and validation.
- Public API documentation: https://api.masjidiapp.cc/ and https://api.masjidiapp.com/. Confirm canonical host with provider before production use.

## 3. Separate four concepts

A. Astronomical sunset: local solar event for a precise coordinate, date and timezone, calculated under a documented convention and settings.

B. Prayer timetable Maghrib/Adhan: value published by a mosque/provider, potentially based on astronomical calculation plus local conventions/adjustments. Retain source and method; do not silently equate it to another provider's value.

C. Mosque communal Iftar event: gathering's announced start time, venue and programme. This is not automatically the time at which the fast ends. Never use a communal event start time as sunset/Maghrib.

D. Taraweeh: separate Ramadan congregational programme. Never derive it from ordinary prayer or Iqamah data.

## 4. Data confidence and publication classes

- VERIFIED_LOCAL_OFFICIAL: current timetable explicitly confirmed by the mosque or an authorised local authority; evidence, scope, effective dates and timezone recorded.
- VERIFIED_PROVIDER: provider record identity-matched to the mosque, with current payload and documented source/method; do not describe as mosque-confirmed unless provider confirms that status.
- CALCULATED_ESTIMATE: UmmahSalah calculation with exact coordinates, IANA timezone, method and settings; label as calculated estimate, not mosque-approved.
- STALE_OR_CONFLICTED: outdated, incomplete or conflicting source; no authoritative fasting display or notification.
- UNKNOWN: missing or unresolved data; no fasting time claim.

A provider's existence record alone does not verify the mosque's timetable. An Iqamah time is never a sunset or fasting-end source.

## 5. Fasting-mode safety rules

1. Do not claim global 100% accuracy or "official everywhere".
2. Do not issue an Iftar/fast-breaking push notification from STALE_OR_CONFLICTED or UNKNOWN data.
3. Do not issue an authoritative fasting-end alert from CALCULATED_ESTIMATE by default. If a future optional estimate is offered, it must be explicitly opt-in, visibly labelled as an estimate, include method/location/source details, and direct users to follow their local mosque or recognised authority. Product and religious review is required before enabling.
4. For VERIFIED_LOCAL_OFFICIAL, display source identity, location, timezone, effective date range and last verification/update date. Do not extend validity beyond the source's effective period.
5. If the mosque source is absent, stale or disputed, show unavailable/not verified rather than silently substituting another mosque's time.
6. Never silently switch source, calculation method, coordinates, timezone or convention.
7. If credible local sources conflict, display the conflict/status and withhold authoritative fasting notifications until resolved.
8. Do not add arbitrary "safety minutes" and imply this guarantees religious correctness. Any local precaution must be an attributed convention chosen by a recognised authority.
9. A communal Iftar event can be displayed as an event with its own start time, clearly distinguished from Maghrib/fast-breaking time.
10. Show whether the time refers to the user's selected location or the mosque's location.

## 6. Validation requirements

Validate correct mosque/coordinate identity; exact date and IANA timezone; daylight-saving transitions; calculation method and adjustments; source authority and provenance; effective date range and last-updated/verified time; sequence/outliers; and whether the value is Maghrib/Adhan, sunset estimate or communal Iftar event start.

Automated checks can catch malformed values, timezone errors, missing dates and anomalies, but cannot prove religious/local authority. Local confirmation remains necessary for an official label.

## 7. UI proposal

Verified mosque timetable:
"Maghrib — 18:42"
"Source: [verified mosque name]"
"Timetable valid: [date range]"
"Last checked: [timestamp]"

Estimate:
"Estimated local sunset — 18:42"
"Calculated using [method] for [location]. Not a mosque-confirmed timetable. Follow your local mosque or recognised authority."

Uncertain:
"Fasting time not verified for this location. Please consult your local mosque or recognised authority."

Communal Iftar:
"Community Iftar gathering — starts 19:00"
"Event time; not the Maghrib/fast-breaking time."

Do not use the same visual treatment for official, estimated and unverified values.

## 8. Launch gates

- No global fasting-time feature until source classes and UI are implemented and tested.
- No Iftar notification from calculated-only or uncertain data at initial launch.
- Pilot with consenting mosques providing current official timetables, across different countries/timezones and DST cases.
- Compare app values with the mosque's current approved timetable for a documented date sample; resolve discrepancies before claiming verification.
- Test stale data, changed settings, timezone/DST, location changes, provider outage, conflicting records and missing Iqamah.
- Preserve the existing Masjid Al-Iman timetable and precedence until identity/source and replacement timetable are explicitly validated and approved.
- Religious advisory review by a locally recognised authority is recommended for product wording and fasting notification policy.

## 9. Questions to Masjidi

Request:
1. One redacted Events API response for an Iftar event and one for a Taraweeh programme.
2. Whether event times carry local timezone, date, recurrence, venue and source/organiser fields.
3. Whether events are created/maintained by mosque administrators or may be crowd-submitted, and what verification status exists.
4. One redacted monthly PDF/PNG calendar and matching JSON response for the same mosque/month.
5. Whether Salah/Adhan values are computed from settings or manually overridden, and how overrides are exposed.
6. Whether calendar PDF/PNG includes Salah and Iqamah only when populated, and how absent Iqamah is represented.
7. Whether responses expose reliable last-updated timestamps and cache delays per endpoint.
8. Guidance on local authority confirmation where provider coverage or Iqamah data is incomplete.

## 10. Roadmap

- RP-169B: live Masjidi directory exploration — ongoing; exact target mosque not matched.
- RP-170: self-service mosque administration and verification design — drafted; not implemented.
- RP-171: fasting-time accuracy and Iftar publication safety — policy drafted; not implemented.
- RP-172: maintenance lifecycle — existing plan to be reviewed against source-quality requirements.
- RP-173: automated maintenance and monitoring — planned.

No app code, database, authentication, Worker, D1, production configuration, secrets, deployment, timetable replacement or PR merge is authorised by this document.
